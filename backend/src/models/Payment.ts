import { Schema, model, type InferSchemaType } from 'mongoose';
import { PAYMENT_METHODS, PAYMENT_STATUSES, PAYMENT_TYPES } from '../config/constants';
import { toJSONOptions } from './common';

/** Simulated payment record - no real money moves through CampusFlow. */
const paymentSchema = new Schema(
  {
    reference: { type: String, required: true, unique: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reservation: { type: Schema.Types.ObjectId, ref: 'Reservation' },
    type: { type: String, enum: PAYMENT_TYPES, required: true },
    description: { type: String, required: true, trim: true, maxlength: 300 },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD' },
    dueDate: { type: Date, required: true },
    paidAt: Date,
    status: { type: String, enum: PAYMENT_STATUSES, default: 'Pending' },
    method: { type: String, enum: PAYMENT_METHODS },
    notes: { type: String, trim: true, default: '' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: toJSONOptions },
);

paymentSchema.index({ student: 1, status: 1, dueDate: -1 });

export type IPayment = InferSchemaType<typeof paymentSchema>;
export const Payment = model('Payment', paymentSchema);
