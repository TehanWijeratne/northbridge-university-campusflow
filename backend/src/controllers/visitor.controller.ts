import type { Request, Response } from 'express';
import { currentUser, isAdmin } from '../middleware/auth';
import { Staff } from '../models/Staff';
import { Visitor } from '../models/Visitor';
import { ApiError } from '../utils/ApiError';
import { makeCode, todayISO } from '../utils/codes';
import { assertOwnerOrAdmin, ok, param } from '../utils/http';
import { containsRegex, str } from '../utils/query';

const POPULATE = [
  { path: 'registeredBy', select: 'name email studentId role' },
  { path: 'hostStaff', select: 'title firstName lastName jobTitle department office' },
  { path: 'reviewedBy', select: 'name' },
];

async function loadOr404(id: string) {
  const v = await Visitor.findById(id).populate(POPULATE);
  if (!v) throw ApiError.notFound('Visitor not found');
  return v;
}

/** Normalises host fields so only the relevant one is stored. */
async function normaliseHost(body: Record<string, unknown>) {
  if (body.hostType === 'Self') {
    body.hostStaff = undefined;
    body.hostDepartment = '';
  } else if (body.hostType === 'Staff') {
    const member = await Staff.findById(body.hostStaff);
    if (!member) throw ApiError.badRequest('Selected staff member not found', { hostStaff: 'Not found' });
    body.hostDepartment = member.department;
  } else if (body.hostType === 'Department') {
    body.hostStaff = undefined;
  }
}

/** GET /api/visitors?status=&date=&search=&scope=today|upcoming */
export async function listVisitors(req: Request, res: Response) {
  const filter: Record<string, unknown> = {};
  if (!isAdmin(req)) filter.registeredBy = currentUser(req)._id;
  const status = str(req.query.status);
  const date = str(req.query.date);
  const search = str(req.query.search);
  const scope = str(req.query.scope);
  if (status) filter.status = status;
  if (date) filter.visitDate = date;
  if (scope === 'today') filter.visitDate = todayISO();
  if (scope === 'upcoming') filter.visitDate = { $gte: todayISO() };
  if (search) {
    const rx = containsRegex(search);
    filter.$or = [{ visitorName: rx }, { passCode: rx }, { phone: rx }];
  }
  const visitors = await Visitor.find(filter).sort({ visitDate: -1, expectedArrival: -1 }).limit(200).populate(POPULATE);
  ok(res, visitors);
}

/** GET /api/visitors/:id */
export async function getVisitor(req: Request, res: Response) {
  const v = await loadOr404(param(req));
  assertOwnerOrAdmin(req, v.registeredBy);
  ok(res, v);
}

/** GET /api/visitors/pass/:code (admin) - gate lookup by pass code. */
export async function findByPass(req: Request, res: Response) {
  const v = await Visitor.findOne({ passCode: param(req, 'code').toUpperCase() }).populate(POPULATE);
  if (!v) throw ApiError.notFound('No visitor with that pass code');
  ok(res, v);
}

/** POST /api/visitors - students' requests start Pending; admin registrations are pre-approved. */
export async function createVisitor(req: Request, res: Response) {
  const user = currentUser(req);
  if (req.body.visitDate < todayISO()) throw ApiError.badRequest('Visit date cannot be in the past', { visitDate: 'Date is in the past' });
  await normaliseHost(req.body);
  const admin = user.role === 'admin';
  const v = await Visitor.create({
    ...req.body,
    passCode: makeCode('VIS'),
    registeredBy: user._id,
    status: admin ? 'Approved' : 'Pending',
    ...(admin ? { reviewedBy: user._id } : {}),
  });
  ok(res, await loadOr404(String(v._id)), 201, admin ? 'Visitor registered and approved' : 'Visitor request submitted');
}

/** PUT /api/visitors/:id - owner edits while Pending (admin any time before check-in). */
export async function updateVisitor(req: Request, res: Response) {
  const v = await Visitor.findById(param(req));
  if (!v) throw ApiError.notFound('Visitor not found');
  assertOwnerOrAdmin(req, v.registeredBy);
  const editable = isAdmin(req) ? ['Pending', 'Approved'] : ['Pending'];
  if (!editable.includes(v.status)) throw ApiError.badRequest(`A ${v.status.toLowerCase()} visit can no longer be edited`);
  if (req.body.visitDate && req.body.visitDate < todayISO()) {
    throw ApiError.badRequest('Visit date cannot be in the past', { visitDate: 'Date is in the past' });
  }
  const body = { ...req.body };
  if (body.hostType) await normaliseHost(body);
  v.set(body);
  await v.save();
  ok(res, await loadOr404(String(v._id)), 200, 'Visitor updated');
}

/** PATCH /api/visitors/:id/review (admin) */
export async function reviewVisitor(req: Request, res: Response) {
  const v = await Visitor.findById(param(req));
  if (!v) throw ApiError.notFound('Visitor not found');
  if (v.status !== 'Pending') throw ApiError.badRequest(`This visit is already ${v.status.toLowerCase()}`);
  v.status = req.body.status;
  v.adminNote = req.body.adminNote ?? '';
  v.reviewedBy = currentUser(req)._id;
  await v.save();
  ok(res, await loadOr404(String(v._id)), 200, `Visitor ${req.body.status.toLowerCase()}`);
}

/** PATCH /api/visitors/:id/check-in (admin) - records arrival at the gate. */
export async function checkIn(req: Request, res: Response) {
  const v = await Visitor.findById(param(req));
  if (!v) throw ApiError.notFound('Visitor not found');
  if (v.status !== 'Approved') throw ApiError.badRequest('Only approved visitors can be checked in');
  if (v.visitDate !== todayISO()) throw ApiError.badRequest(`This visit is scheduled for ${v.visitDate}`);
  v.status = 'Checked In';
  v.checkInAt = new Date();
  await v.save();
  ok(res, await loadOr404(String(v._id)), 200, `${v.visitorName} checked in`);
}

/** PATCH /api/visitors/:id/check-out (admin) */
export async function checkOut(req: Request, res: Response) {
  const v = await Visitor.findById(param(req));
  if (!v) throw ApiError.notFound('Visitor not found');
  if (v.status !== 'Checked In') throw ApiError.badRequest('Visitor is not checked in');
  v.status = 'Checked Out';
  v.checkOutAt = new Date();
  await v.save();
  ok(res, await loadOr404(String(v._id)), 200, `${v.visitorName} checked out`);
}

/** DELETE /api/visitors/:id - owner withdraws a Pending request; admin may delete any record. */
export async function deleteVisitor(req: Request, res: Response) {
  const v = await Visitor.findById(param(req));
  if (!v) throw ApiError.notFound('Visitor not found');
  assertOwnerOrAdmin(req, v.registeredBy);
  if (!isAdmin(req) && v.status !== 'Pending') throw ApiError.badRequest('Only pending requests can be withdrawn');
  await v.deleteOne();
  ok(res, null, 200, 'Visitor record deleted');
}
