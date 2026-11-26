import { Schema, model, type InferSchemaType } from 'mongoose';
import { NEWS_CATEGORIES, NEWS_TYPES } from '../config/constants';
import { fileSchema, toJSONOptions } from './common';

/**
 * Module 7 - News & Events. One collection for both kinds of post:
 *  - News:  title, summary, content, image
 *  - Event: the same plus eventDate (YYYY-MM-DD), optional start/end time and location
 */
const newsSchema = new Schema(
  {
    type: { type: String, enum: NEWS_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    summary: { type: String, required: true, trim: true, maxlength: 280 },
    content: { type: String, trim: true, default: '', maxlength: 5000 },
    category: { type: String, enum: NEWS_CATEGORIES, default: 'Campus' },
    image: fileSchema,
    eventDate: { type: String }, // events only, campus-local date
    startTime: { type: String }, // HH:mm
    endTime: { type: String },
    location: { type: String, trim: true, default: '' },
    isPublished: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: toJSONOptions },
);

newsSchema.index({ type: 1, isPublished: 1, eventDate: 1 });
newsSchema.index({ createdAt: -1 });

export type INews = InferSchemaType<typeof newsSchema>;
export const News = model('News', newsSchema);
