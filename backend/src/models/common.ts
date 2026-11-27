import { Schema } from 'mongoose';

/** A stored file (Cloudinary or local disk). publicId is used to delete it later. */
export interface FileRef {
  url: string;
  publicId: string;
}

export const fileSchema = new Schema<FileRef>(
  { url: { type: String, required: true }, publicId: { type: String, required: true } },
  { _id: false },
);

/** Strips internal fields when documents are sent as JSON. */
export const toJSONOptions = {
  virtuals: true,
  versionKey: false,
  transform(_doc: unknown, ret: Record<string, unknown>) {
    delete ret.id;
    delete ret.password;
    delete ret.tokenVersion;
    return ret;
  },
};
