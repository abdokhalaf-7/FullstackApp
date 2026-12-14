import mongoose, { Schema, type Document } from 'mongoose';
import type { ContentStatus } from './Unit.js';

export interface ITrack extends Document {
  slug: string;
  titleEn: string;
  titleAr: string;
  description: string;
  order: number;
  badgeColor: string;
  status: ContentStatus;
  createdAt: Date;
  updatedAt: Date;
}

const trackSchema = new Schema<ITrack>(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    titleEn: { type: String, required: true, trim: true, maxlength: 120 },
    titleAr: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '', trim: true, maxlength: 1000 },
    order: { type: Number, required: true, index: true },
    badgeColor: { type: String, default: '#83D8C2' },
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

export const TrackModel = mongoose.model<ITrack>('Track', trackSchema);
