import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import type { COMPLAINT_STATUSES } from '../config/constants';
import { currentUser } from '../middleware/auth';

type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];
import { Complaint, Facility, Payment, Reservation, Staff, User, Visitor } from '../models';
import { autoCompletePast } from '../services/reservation.service';
import { todayISO } from '../utils/codes';
import { ok } from '../utils/http';

const OPEN: ComplaintStatus[] = ['Submitted', 'Under Review', 'In Progress'];

function nextDays(n: number) {
  const out: string[] = [];
  const d = new Date();
  for (let i = 0; i < n; i++) {
    out.push(todayISO(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

/** GET /api/dashboard/admin - campus-wide overview. */
export async function adminDashboard(_req: Request, res: Response) {
  await autoCompletePast();
  const today = todayISO();
  const week = nextDays(7);

  const [
    students, staff, facilities, availableFacilities, pendingReservations, todaysReservations,
    openComplaints, highPriority, visitorsToday, visitorsOnCampus, pendingVisitors, paymentTotals, perDay,
    recentReservations, recentComplaints,
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    Staff.countDocuments({ isActive: true }),
    Facility.countDocuments(),
    Facility.countDocuments({ isAvailable: true }),
    Reservation.countDocuments({ status: 'Pending' }),
    Reservation.countDocuments({ date: today, status: 'Approved' }),
    Complaint.countDocuments({ status: { $in: OPEN } }),
    Complaint.countDocuments({ status: { $in: OPEN }, priority: 'High' }),
    Visitor.countDocuments({ visitDate: today, status: { $in: ['Approved', 'Checked In', 'Checked Out'] } }),
    Visitor.countDocuments({ status: 'Checked In' }),
    Visitor.countDocuments({ status: 'Pending' }),
    Payment.aggregate<{ _id: string; total: number }>([{ $group: { _id: '$status', total: { $sum: '$amount' } } }]),
    Reservation.aggregate<{ _id: string; count: number }>([
      { $match: { date: { $in: week }, status: { $in: ['Pending', 'Approved'] } } },
      { $group: { _id: '$date', count: { $sum: 1 } } },
    ]),
    Reservation.find({ status: 'Pending' }).sort({ createdAt: -1 }).limit(5)
      .populate('facility', 'name image').populate('user', 'name studentId'),
    Complaint.find({ status: { $in: OPEN } }).sort({ createdAt: -1 }).limit(5).populate('user', 'name'),
  ]);

  const total = (s: string) => paymentTotals.find((p) => p._id === s)?.total ?? 0;
  const perDayMap = new Map(perDay.map((p) => [p._id, p.count]));

  ok(res, {
    counts: {
      students, staff, facilities, availableFacilities, pendingReservations, todaysReservations,
      openComplaints, highPriority, visitorsToday, visitorsOnCampus, pendingVisitors,
    },
    payments: { collected: total('Paid'), outstanding: total('Pending') + total('Overdue'), overdue: total('Overdue'), currency: 'USD' },
    reservationsNext7Days: week.map((date) => ({ date, count: perDayMap.get(date) ?? 0 })),
    recentReservations,
    recentComplaints,
  });
}

/** GET /api/dashboard/student - personal overview for the home screen. */
export async function studentDashboard(req: Request, res: Response) {
  await autoCompletePast();
  const user = currentUser(req);
  const uid = new Types.ObjectId(String(user._id));
  const today = todayISO();

  const [upcoming, pendingCount, openRequests, dueAgg, upcomingVisitors, totalBookings, featured] = await Promise.all([
    Reservation.find({ user: uid, date: { $gte: today }, status: { $in: ['Pending', 'Approved'] } })
      .sort({ date: 1, startMinutes: 1 }).limit(10)
      .populate('facility', 'name building image category'),
    Reservation.countDocuments({ user: uid, status: 'Pending' }),
    Complaint.countDocuments({ user: uid, status: { $in: OPEN } }),
    Payment.aggregate<{ total: number; count: number }>([
      { $match: { student: uid, status: { $in: ['Pending', 'Overdue'] } } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Visitor.countDocuments({ registeredBy: uid, visitDate: { $gte: today }, status: { $in: ['Pending', 'Approved'] } }),
    Reservation.countDocuments({ user: uid }),
    Facility.find({ isAvailable: true }).sort({ capacity: -1 }).limit(6),
  ]);

  ok(res, {
    upcomingReservations: upcoming,
    counts: { pendingReservations: pendingCount, openRequests, upcomingVisitors, totalBookings },
    paymentsDue: { total: dueAgg[0]?.total ?? 0, count: dueAgg[0]?.count ?? 0, currency: 'USD' },
    featuredFacilities: featured,
  });
}
