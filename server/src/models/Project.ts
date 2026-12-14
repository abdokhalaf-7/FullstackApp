import mongoose, { Schema, type Document } from 'mongoose';
import type { ContentStatus } from './Unit.js';

export interface IProject extends Document {
  title: string;
  slug: string;
  itemNumber: number;
  order: number;
  description: string;
  goalAr: string;
  skills: string[];
  requirements: string[];
  suggestedSteps: string[];
  acceptanceCriteria: string[];
  starterCode: string;
  status: ContentStatus;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    title: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    itemNumber: { type: Number, required: true },
    order: { type: Number, required: true },
    description: { type: String, required: true },
    goalAr: { type: String, required: true },
    skills: { type: [String], default: [] },
    requirements: { type: [String], default: [] },
    suggestedSteps: { type: [String], default: [] },
    acceptanceCriteria: { type: [String], default: [] },
    starterCode: { type: String, default: '' },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'published',
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

export const ProjectModel = mongoose.model<IProject>('Project', projectSchema);
