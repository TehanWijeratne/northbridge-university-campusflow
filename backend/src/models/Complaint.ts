import { Schema, model, type InferSchemaType } from 'mongoose';
import { COMPLAINT_CATEGORIES, COMPLAINT_PRIORITIES, COMPLAINT_STATUSES, COMPLAINT_TYPES } from '../config/constants';
import { fileSchema, toJSONOptions } from './common';

const historySchema = new Schema(
  {
    status: { type: String, enum: COMPLAINT_STATUSES, required: true },
    note: { type: String, default: '' },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const complaintSchema = new Schema(
  {
    ticketNo: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: COMPLAINT_TYPES, required: true },
    category: { type: String, enum: COMPLAINT_CATEGORIES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    location: { type: String, trim: true, default: '' },
    facility: { type: Schema.Types.ObjectId, ref: 'Facility' },
    priority: { type: String, enum: COMPLAINT_PRIORITIES, default: 'Medium' },
    attachments: { type: [fileSchema], default: [] },
    status: { type: String, enum: COMPLAINT_STATUSES, default: 'Submitted' },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'Staff' },
    adminResponse: { type: String, trim: true, default: '' },
    history: { type: [historySchema], default: [] },
    resolvedAt: Date,
  },
  { timestamps: true, toJSON: toJSONOptions },
);

complaintSchema.index({ user: 1, createdAt: -1 });
complaintSchema.index({ status: 1, priority: 1 });

export type IComplaint = InferSchemaType<typeof complaintSchema>;
export const Complaint = model('Complaint', complaintSchema);
