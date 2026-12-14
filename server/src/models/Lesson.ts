import mongoose, { Schema, type Document, type Types } from 'mongoose';
import type { ContentStatus } from './Unit.js';

export type CompletionPolicy =
  | 'manual'
  | 'video_or_manual'
  | 'quiz_required'
  | 'practice_and_gate';

export interface ILesson extends Document {
  trackSlug: string;
  unitId: Types.ObjectId;
  title: string;
  shortTitle: string;
  slug: string;
  lessonNumber: number;
  order: number;
  estimatedDuration: number;
  contentTags: string;
  objectives: string[];
  prerequisites: Types.ObjectId[];
  completionPolicy: CompletionPolicy;
  requiredPracticeCount: number;
  status: ContentStatus;
  createdAt: Date;
  updatedAt: Date;
}

const lessonSchema = new Schema<ILesson>(
  {
    trackSlug: {
      type: String,
      default: 'cpp-core',
      lowercase: true,
      trim: true,
      index: true,
    },
    unitId: {
      type: Schema.Types.ObjectId,
      ref: 'Unit',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    shortTitle: { type: String, trim: true, maxlength: 120, default: '' },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    lessonNumber: { type: Number, required: true },
    order: { type: Number, required: true },
    estimatedDuration: { type: Number, default: 5, min: 1, max: 180 },
    contentTags: { type: String, default: 'فيديو، أنيميشن' },
    objectives: { type: [String], default: [] },
    prerequisites: {
      type: [{ type: Schema.Types.ObjectId, ref: 'Lesson' }],
      default: [],
    },
    completionPolicy: {
      type: String,
      enum: ['manual', 'video_or_manual', 'quiz_required', 'practice_and_gate'],
      default: 'manual',
      required: true,
    },
    requiredPracticeCount: { type: Number, default: 0, min: 0 },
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

lessonSchema.index({ unitId: 1, order: 1 });
lessonSchema.index({ lessonNumber: 1 });

export const LessonModel = mongoose.model<ILesson>('Lesson', lessonSchema);
