import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type LessonProgressStatus = 'not_started' | 'in_progress' | 'completed';

export interface IProgress extends Document {
  userId: Types.ObjectId;
  lessonId: Types.ObjectId;
  status: LessonProgressStatus;
  lastPositionSeconds: number;
  videoCompleted: boolean;
  completedExercises: string[];
  quizPassed: boolean;
  gatePassed: boolean;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const progressSchema = new Schema<IProgress>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    lessonId: {
      type: Schema.Types.ObjectId,
      ref: 'Lesson',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed'],
      default: 'not_started',
      required: true,
    },
    lastPositionSeconds: { type: Number, default: 0, min: 0 },
    videoCompleted: { type: Boolean, default: false },
    completedExercises: { type: [String], default: [] },
    quizPassed: { type: Boolean, default: false },
    gatePassed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: 'progress',
  },
);

progressSchema.index({ userId: 1, lessonId: 1 }, { unique: true });

export const ProgressModel = mongoose.model<IProgress>(
  'Progress',
  progressSchema,
);
