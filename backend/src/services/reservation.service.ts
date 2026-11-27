import type { Types } from 'mongoose';
import type { ReservationStatus } from '../config/constants';
import { Facility } from '../models/Facility';
import { Payment } from '../models/Payment';
import { Reservation } from '../models/Reservation';
import { ApiError } from '../utils/ApiError';
import { makeCode, toMinutes, todayISO } from '../utils/codes';

export interface SlotInput {
  facility: string;
  date: string;
  startTime: string;
  endTime: string;
  attendees?: number;
}

const ACTIVE: ReservationStatus[] = ['Pending', 'Approved'];

/**
 * Two bookings overlap when one starts before the other ends AND ends after the other starts.
 *   existing:   |-----|
 *   new:            |-----|   -> overlap (new.start < existing.end && new.end > existing.start)
 *   new:              |---|   -> no overlap when new.start === existing.end (back-to-back is fine)
 */
export async function findConflict(
  facilityId: string | Types.ObjectId, date: string, start: number, end: number, excludeId?: string,
  statuses: ReservationStatus[] = ACTIVE,
) {
  return Reservation.findOne({
    facility: facilityId,
    date,
    status: { $in: statuses },
    startMinutes: { $lt: end },
    endMinutes: { $gt: start },
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  });
}

/** Runs every business rule for a requested slot and returns the facility + computed minutes. */
export async function validateSlot(input: SlotInput, excludeId?: string) {
  const facility = await Facility.findById(input.facility);
  if (!facility) throw ApiError.notFound('Facility not found');
  if (!facility.isAvailable) throw ApiError.badRequest('This facility is currently unavailable for booking');

  const start = toMinutes(input.startTime);
  const end = toMinutes(input.endTime);
  if (end <= start) throw ApiError.badRequest('End time must be after start time', { endTime: 'Must be after start time' });
  if (end - start > 8 * 60) throw ApiError.badRequest('A single booking cannot exceed 8 hours', { endTime: 'Maximum 8 hours' });

  const opens = toMinutes(facility.openingTime ?? '00:00');
  const closes = toMinutes(facility.closingTime ?? '23:59');
  if (start < opens || end > closes) {
    throw ApiError.badRequest(`${facility.name} is open ${facility.openingTime}-${facility.closingTime}`, {
      startTime: `Open ${facility.openingTime}-${facility.closingTime}`,
    });
  }

  const today = todayISO();
  if (input.date < today) throw ApiError.badRequest('You cannot book a date in the past', { date: 'Date is in the past' });
  if (input.date === today) {
    const now = new Date();
    if (start <= now.getHours() * 60 + now.getMinutes()) {
      throw ApiError.badRequest('That start time has already passed', { startTime: 'Time has passed' });
    }
  }

  if (input.attendees && input.attendees > facility.capacity) {
    throw ApiError.badRequest(`Maximum capacity is ${facility.capacity}`, { attendees: `Max ${facility.capacity}` });
  }

  const clash = await findConflict(facility._id, input.date, start, end, excludeId);
  if (clash) {
    throw ApiError.conflict(
      `${facility.name} is already booked ${clash.startTime}-${clash.endTime} on that day. Please choose another time.`,
      { startTime: 'Time slot unavailable' },
    );
  }
  return { facility, start, end };
}

/** When a paid facility booking is approved, raise a (simulated) payment for the student. */
export async function createBookingPayment(reservationId: Types.ObjectId, adminId: Types.ObjectId) {
  const reservation = await Reservation.findById(reservationId).populate<{ facility: { name: string; hourlyRate: number } }>('facility', 'name hourlyRate');
  if (!reservation || !reservation.facility?.hourlyRate) return null;
  if (reservation.payment) return Payment.findById(reservation.payment);

  const hours = (reservation.endMinutes - reservation.startMinutes) / 60;
  const payment = await Payment.create({
    reference: makeCode('PAY', 8),
    student: reservation.user,
    reservation: reservation._id,
    type: 'Facility Booking',
    description: `${reservation.facility.name} booking on ${reservation.date} (${reservation.startTime}-${reservation.endTime})`,
    amount: Math.round(hours * reservation.facility.hourlyRate * 100) / 100,
    dueDate: new Date(`${reservation.date}T00:00:00`),
    createdBy: adminId,
  });
  reservation.payment = payment._id;
  await reservation.save();
  return payment;
}

/** When a booking is rejected or cancelled, void its unpaid payment (or mark a paid one refunded). */
export async function voidBookingPayment(paymentId?: Types.ObjectId | null) {
  if (!paymentId) return;
  const payment = await Payment.findById(paymentId);
  if (!payment) return;
  if (payment.status === 'Paid') {
    payment.status = 'Refunded';
    payment.notes = 'Refunded automatically - reservation cancelled';
    await payment.save();
  } else if (payment.status !== 'Refunded') {
    await payment.deleteOne();
  }
}

/** Approved bookings whose date has passed become "Completed" (run lazily when lists are read). */
export async function autoCompletePast() {
  await Reservation.updateMany({ status: 'Approved', date: { $lt: todayISO() } }, { $set: { status: 'Completed' } });
}
