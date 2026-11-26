import { Schema, model, type InferSchemaType } from 'mongoose';
import { FACILITY_CATEGORIES } from '../config/constants';
import { fileSchema, toJSONOptions } from './common';

const facilitySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    category: { type: String, enum: FACILITY_CATEGORIES, required: true },
    building: { type: String, required: true, trim: true },
    location: { type: String, trim: true, default: '' }, // e.g. "Level 2, Room 204"
    description: { type: String, trim: true, default: '', maxlength: 2000 },
    capacity: { type: Number, required: true, min: 1 },
    amenities: { type: [String], default: [] },
    openingTime: { type: String, default: '08:00' }, // HH:mm, 24h
    closingTime: { type: String, default: '20:00' },
    hourlyRate: { type: Number, default: 0, min: 0 }, // 0 = free to book
    isAvailable: { type: Boolean, default: true },
    image: fileSchema,
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: toJSONOptions },
);

facilitySchema.index({ category: 1, isAvailable: 1 });

export type IFacility = InferSchemaType<typeof facilitySchema>;
export const Facility = model('Facility', facilitySchema);
