import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { currentUser, isAdmin } from '../middleware/auth';
import { Payment } from '../models/Payment';
import { Reservation } from '../models/Reservation';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { makeCode } from '../utils/codes';
import { assertOwnerOrAdmin, ok, param } from '../utils/http';
import { containsRegex, str } from '../utils/query';

const POPULATE = [
  { path: 'student', select: 'name email studentId' },
  { path: 'reservation', select: 'reference date startTime endTime' },
];

/** Pending payments past their due date become Overdue (run lazily on read). */
async function markOverdue() {
  await Payment.updateMany({ status: 'Pending', dueDate: { $lt: new Date() } }, { $set: { status: 'Overdue' } });
}

/** GET /api/payments?status=&type=&student=&search= */
export async function listPayments(req: Request, res: Response) {
  await markOverdue();
  const filter: Record<string, unknown> = {};
  if (!isAdmin(req)) filter.student = currentUser(req)._id;
  else if (str(req.query.student)) filter.student = str(req.query.student);

  const status = str(req.query.status);
  const type = str(req.query.type);
  const search = str(req.query.search);
  if (status) filter.status = status;
  if (type) filter.type = type;
  if (search) filter.$or = [{ reference: containsRegex(search) }, { description: containsRegex(search) }];

  const payments = await Payment.find(filter).sort({ dueDate: -1 }).limit(300).populate(POPULATE);
  ok(res, payments);
}

/** GET /api/payments/summary - totals by status (+ by type for admins). */
export async function paymentSummary(req: Request, res: Response) {
  await markOverdue();
  const match: Record<string, unknown> = {};
  if (!isAdmin(req)) match.student = new Types.ObjectId(String(currentUser(req)._id));

  const [byStatus, byType] = await Promise.all([
    Payment.aggregate<{ _id: string; total: number; count: number }>([
      { $match: match },
      { $group: { _id: '$status', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Payment.aggregate<{ _id: string; total: number; count: number }>([
      { $match: { ...match, status: 'Paid' } },
      { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
  ]);

  const get = (s: string) => byStatus.find((b) => b._id === s) ?? { total: 0, count: 0 };
  ok(res, {
    currency: 'USD',
    paid: get('Paid'),
    pending: get('Pending'),
    overdue: get('Overdue'),
    refunded: get('Refunded'),
    outstanding: get('Pending').total + get('Overdue').total,
    collectedByType: byType.map((t) => ({ type: t._id, total: t.total, count: t.count })),
  });
}

/** GET /api/payments/:id */
export async function getPayment(req: Request, res: Response) {
  const p = await Payment.findById(param(req)).populate(POPULATE);
  if (!p) throw ApiError.notFound('Payment not found');
  assertOwnerOrAdmin(req, p.student);
  ok(res, p);
}

async function assertStudent(id: string) {
  const student = await User.findById(id);
  if (!student || student.role !== 'student') throw ApiError.badRequest('Select a valid student', { student: 'Student not found' });
}

async function assertReservationBelongs(reservationId: string | undefined, studentId: string) {
  if (!reservationId) return;
  const r = await Reservation.findById(reservationId);
  if (!r || String(r.user) !== studentId) {
    throw ApiError.badRequest('Reservation does not belong to this student', { reservation: 'Invalid reservation' });
  }
}

/** Keeps paidAt / method consistent with the status an admin picks. */
function syncPaidFields(data: Record<string, unknown>) {
  if (data.status === 'Paid') {
    data.paidAt ??= new Date();
    data.method ??= 'Cash';
  } else if (data.status === 'Pending' || data.status === 'Overdue') {
    data.paidAt = undefined;
  }
}

/** POST /api/payments (admin) */
export async function createPayment(req: Request, res: Response) {
  const data = { ...req.body, reference: makeCode('PAY', 8), createdBy: currentUser(req)._id };
  await assertStudent(data.student);
  await assertReservationBelongs(data.reservation, data.student);
  data.dueDate = new Date(`${data.dueDate}T00:00:00`);
  syncPaidFields(data);
  const payment = await Payment.create(data);
  ok(res, await payment.populate(POPULATE), 201, 'Payment record created');
}

/** PUT /api/payments/:id (admin) */
export async function updatePayment(req: Request, res: Response) {
  const payment = await Payment.findById(param(req));
  if (!payment) throw ApiError.notFound('Payment not found');
  const data = { ...req.body };
  if (data.student) await assertStudent(data.student);
  await assertReservationBelongs(data.reservation, data.student ?? String(payment.student));
  if (data.dueDate) data.dueDate = new Date(`${data.dueDate}T00:00:00`);
  if (data.status && data.status !== payment.status) {
    if (data.status === 'Paid') data.paidAt = payment.paidAt;
    syncPaidFields(data);
  }
  payment.set(data);
  await payment.save();
  ok(res, await payment.populate(POPULATE), 200, 'Payment updated');
}

/** DELETE /api/payments/:id (admin) */
export async function deletePayment(req: Request, res: Response) {
  const payment = await Payment.findById(param(req));
  if (!payment) throw ApiError.notFound('Payment not found');
  if (payment.reservation) await Reservation.updateOne({ _id: payment.reservation }, { $unset: { payment: 1 } });
  await payment.deleteOne();
  ok(res, null, 200, 'Payment deleted');
}

/**
 * POST /api/payments/:id/pay - SIMULATED checkout for the student's own invoice.
 * No card data is collected and no gateway is contacted; the record is simply marked Paid.
 */
export async function payNow(req: Request, res: Response) {
  const payment = await Payment.findById(param(req));
  if (!payment) throw ApiError.notFound('Payment not found');
  assertOwnerOrAdmin(req, payment.student);
  if (!['Pending', 'Overdue'].includes(payment.status)) {
    throw ApiError.badRequest(`This payment is already ${payment.status.toLowerCase()}`);
  }
  payment.status = 'Paid';
  payment.method = req.body.method;
  payment.paidAt = new Date();
  payment.notes = 'Simulated payment via CampusFlow (no funds transferred)';
  await payment.save();
  ok(res, await payment.populate(POPULATE), 200, 'Payment successful (simulated)');
}
