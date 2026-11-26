import { Schema, model, type InferSchemaType } from 'mongoose';
import { DEPARTMENTS } from '../config/constants';
import { fileSchema, toJSONOptions } from './common';

const staffSchema = new Schema(
  {
    staffId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, trim: true, default: '' }, // Dr., Prof., Ms. ...
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    jobTitle: { type: String, required: true, trim: true },
    department: { type: String, enum: DEPARTMENTS, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    office: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, default: '', maxlength: 1000 },
    photo: fileSchema,
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: toJSONOptions,
    virtuals: {
      fullName: {
        get(this: { title?: string; firstName: string; lastName: string }) {
          return [this.title, this.firstName, this.lastName].filter(Boolean).join(' ');
        },
      },
    },
  },
);

staffSchema.index({ department: 1, lastName: 1 });

export type IStaff = InferSchemaType<typeof staffSchema>;
export const Staff = model('Staff', staffSchema);
