import mongoose, { Schema, type Document } from 'mongoose';

export type ContentStatus = 'draft' | 'published' | 'archived';

export interface IUnit extends Document {
  trackSlug: string;
  title: string;
  slug: string;
  description: string;
  order: number;
  thumbnailUrl: string | null;
  status: ContentStatus;
  createdAt: Date;
  updatedAt: Date;
}

const unitSchema = new Schema<IUnit>(
  {
    trackSlug: {
      type: String,
      default: 'cpp-core',
      lowercase: true,
      trim: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: { type: String, default: '', trim: true, maxlength: 1000 },
    order: { type: Number, required: true, index: true },
    thumbnailUrl: { type: String, default: null },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'published',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

export const UnitModel = mongoose.model<IUnit>('Unit', unitSchema);
