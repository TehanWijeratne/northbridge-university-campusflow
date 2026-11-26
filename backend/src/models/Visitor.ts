import { Schema, model, type InferSchemaType } from 'mongoose';
import { DEPARTMENTS, VISITOR_STATUSES } from '../config/constants';
import { toJSONOptions } from './common';

const visitorSchema = new Schema(
  {
    passCode: { type: String, required: true, unique: true },
    registeredBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    visitorName: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    idNumber: { type: String, trim: true, default: '' }, // national ID / passport
    purpose: { type: String, required: true, trim: true, maxlength: 300 },
    hostType: { type: String, enum: ['Self', 'Staff', 'Department'], required: true },
    hostStaff: { type: Schema.Types.ObjectId, ref: 'Staff' },
    hostDepartment: { type: String, enum: [...DEPARTMENTS, ''], default: '' },
    visitDate: { type: String, required: true }, // YYYY-MM-DD
    expectedArrival: { type: String, required: true }, // HH:mm
    vehicleNumber: { type: String, trim: true, uppercase: true, default: '' },
    status: { type: String, enum: VISITOR_STATUSES, default: 'Pending' },
    adminNote: { type: String, trim: true, default: '' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    checkInAt: Date,
    checkOutAt: Date,
  },
  { timestamps: true, toJSON: toJSONOptions },
);

visitorSchema.index({ visitDate: 1, status: 1 });
visitorSchema.index({ registeredBy: 1, createdAt: -1 });

export type IVisitor = InferSchemaType<typeof visitorSchema>;
export const Visitor = model('Visitor', visitorSchema);
