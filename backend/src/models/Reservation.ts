import { Schema, model, type InferSchemaType } from 'mongoose';
import { RESERVATION_STATUSES } from '../config/constants';
import { toJSONOptions } from './common';

const reservationSchema = new Schema(
  {
    reference: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    facility: { type: Schema.Types.ObjectId, ref: 'Facility', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD (campus local date)
    startTime: { type: String, required: true }, // HH:mm
    endTime: { type: String, required: true },
    // Minutes since midnight - makes overlap checks simple numeric comparisons
    startMinutes: { type: Number, required: true },
    endMinutes: { type: Number, required: true },
    purpose: { type: String, required: true, trim: true, maxlength: 300 },
    attendees: { type: Number, default: 1, min: 1 },
    status: { type: String, enum: RESERVATION_STATUSES, default: 'Pending' },
    adminNote: { type: String, trim: true, default: '' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    cancelledAt: Date,
    payment: { type: Schema.Types.ObjectId, ref: 'Payment' },
  },
  { timestamps: true, toJSON: toJSONOptions },
);

// Speeds up the conflict check (same facility, same day, active status)
reservationSchema.index({ facility: 1, date: 1, status: 1 });
reservationSchema.index({ user: 1, createdAt: -1 });

export type IReservation = InferSchemaType<typeof reservationSchema>;
export const Reservation = model('Reservation', reservationSchema);
