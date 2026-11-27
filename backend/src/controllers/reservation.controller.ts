import type { Request, Response } from 'express';
import { currentUser, isAdmin } from '../middleware/auth';
import { Reservation } from '../models/Reservation';
import {
  autoCompletePast, createBookingPayment, findConflict, validateSlot, voidBookingPayment,
} from '../services/reservation.service';
import { ApiError } from '../utils/ApiError';
import { makeCode, todayISO } from '../utils/codes';
import { assertOwnerOrAdmin, ok, param } from '../utils/http';
import { str } from '../utils/query';

const POPULATE = [
  { path: 'facility', select: 'name code building location category image hourlyRate capacity' },
  { path: 'user', select: 'name email studentId' },
  { path: 'payment', select: 'reference amount status currency' },
];

async function loadOr404(id: string) {
  const r = await Reservation.findById(id).populate(POPULATE);
  if (!r) throw ApiError.notFound('Reservation not found');
  return r;
}

/** GET /api/reservations?status=&facility=&date=&scope=upcoming|past  (students only see their own) */
export async function listReservations(req: Request, res: Response) {
  await autoCompletePast();
  const filter: Record<string, unknown> = {};
  if (!isAdmin(req)) filter.user = currentUser(req)._id;

  const status = str(req.query.status);
  const facility = str(req.query.facility);
  const date = str(req.query.date);
  const scope = str(req.query.scope);
  if (status) filter.status = status;
  if (facility) filter.facility = facility;
  if (date) filter.date = date;
  if (scope === 'upcoming') filter.date = { $gte: todayISO() };
  if (scope === 'past') filter.date = { $lt: todayISO() };

  const sort = scope === 'upcoming' ? { date: 1, startMinutes: 1 } as const : { date: -1, startMinutes: -1 } as const;
  const reservations = await Reservation.find(filter).sort(sort).limit(200).populate(POPULATE);
  ok(res, reservations);
}

/** GET /api/reservations/:id */
export async function getReservation(req: Request, res: Response) {
  const r = await loadOr404(param(req));
  assertOwnerOrAdmin(req, r.user);
  ok(res, r);
}

/** POST /api/reservations - student requests a booking (status Pending). */
export async function createReservation(req: Request, res: Response) {
  const { facility, date, startTime, endTime, purpose, attendees } = req.body;
  const { start, end } = await validateSlot({ facility, date, startTime, endTime, attendees });

  const created = await Reservation.create({
    reference: makeCode('RSV'),
    user: currentUser(req)._id,
    facility,
    date,
    startTime,
    endTime,
    startMinutes: start,
    endMinutes: end,
    purpose,
    attendees: attendees ?? 1,
  });
  ok(res, await loadOr404(String(created._id)), 201, 'Reservation request submitted');
}

/** PUT /api/reservations/:id - owner may edit while still Pending. */
export async function updateReservation(req: Request, res: Response) {
  const r = await Reservation.findById(param(req));
  if (!r) throw ApiError.notFound('Reservation not found');
  assertOwnerOrAdmin(req, r.user);
  if (r.status !== 'Pending') throw ApiError.badRequest(`A ${r.status.toLowerCase()} reservation can no longer be edited`);

  const next = {
    facility: String(r.facility),
    date: req.body.date ?? r.date,
    startTime: req.body.startTime ?? r.startTime,
    endTime: req.body.endTime ?? r.endTime,
    attendees: req.body.attendees ?? r.attendees,
  };
  const { start, end } = await validateSlot(next, String(r._id));
  r.set({ ...next, startMinutes: start, endMinutes: end, purpose: req.body.purpose ?? r.purpose });
  await r.save();
  ok(res, await loadOr404(String(r._id)), 200, 'Reservation updated');
}

/** PATCH /api/reservations/:id/status (admin) - Approve / Reject / Complete. */
export async function reviewReservation(req: Request, res: Response) {
  const r = await Reservation.findById(param(req));
  if (!r) throw ApiError.notFound('Reservation not found');
  const { status, adminNote } = req.body as { status: 'Approved' | 'Rejected' | 'Completed'; adminNote?: string };

  const allowed: Record<string, string[]> = {
    Pending: ['Approved', 'Rejected'],
    Approved: ['Completed', 'Rejected'],
  };
  if (!allowed[r.status]?.includes(status)) {
    throw ApiError.badRequest(`Cannot change a ${r.status} reservation to ${status}`);
  }

  if (status === 'Approved') {
    // Re-check against APPROVED bookings only: two overlapping requests can both be pending (e.g. sent at
    // the same instant), and only one of them may ever be approved.
    const clash = await findConflict(r.facility, r.date, r.startMinutes, r.endMinutes, String(r._id), ['Approved']);
    if (clash) {
      throw ApiError.conflict(`Conflicts with approved booking ${clash.reference} (${clash.startTime}-${clash.endTime})`);
    }
  }

  const admin = currentUser(req);
  r.status = status;
  if (adminNote !== undefined) r.adminNote = adminNote;
  r.reviewedBy = admin._id;
  r.reviewedAt = new Date();
  await r.save();

  if (status === 'Approved') await createBookingPayment(r._id, admin._id);
  if (status === 'Rejected') await voidBookingPayment(r.payment);

  ok(res, await loadOr404(String(r._id)), 200, `Reservation ${status.toLowerCase()}`);
}

/** PATCH /api/reservations/:id/cancel - owner (or admin) cancels a pending/approved booking. */
export async function cancelReservation(req: Request, res: Response) {
  const r = await Reservation.findById(param(req));
  if (!r) throw ApiError.notFound('Reservation not found');
  assertOwnerOrAdmin(req, r.user);
  if (!['Pending', 'Approved'].includes(r.status)) {
    throw ApiError.badRequest(`A ${r.status.toLowerCase()} reservation cannot be cancelled`);
  }
  if (r.date < todayISO()) throw ApiError.badRequest('Past reservations cannot be cancelled');

  r.status = 'Cancelled';
  r.cancelledAt = new Date();
  await r.save();
  await voidBookingPayment(r.payment);
  ok(res, await loadOr404(String(r._id)), 200, 'Reservation cancelled');
}

/** DELETE /api/reservations/:id (admin) - permanently remove a record. */
export async function deleteReservation(req: Request, res: Response) {
  const r = await Reservation.findById(param(req));
  if (!r) throw ApiError.notFound('Reservation not found');
  await voidBookingPayment(r.payment);
  await r.deleteOne();
  ok(res, null, 200, 'Reservation deleted');
}
