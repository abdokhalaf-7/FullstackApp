import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IProjectProgress extends Document {
  userId: Types.ObjectId;
  projectId: Types.ObjectId;
  status: 'not_started' | 'in_progress' | 'completed';
  completedCriteria: string[];
  notes: string;
  repoUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

const projectProgressSchema = new Schema<IProjectProgress>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed'],
      default: 'not_started',
    },
    completedCriteria: { type: [String], default: [] },
    notes: { type: String, default: '', maxlength: 5000 },
    repoUrl: { type: String, default: '', maxlength: 500 },
  },
  {
    timestamps: true,
    collection: 'projectProgress',
  },
);

projectProgressSchema.index({ userId: 1, projectId: 1 }, { unique: true });

export const ProjectProgressModel = mongoose.model<IProjectProgress>(
  'ProjectProgress',
  projectProgressSchema,
);
