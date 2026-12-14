import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type CodeExecutionStatus =
  | 'queued'
  | 'running'
  | 'accepted'
  | 'wrong_answer'
  | 'compile_error'
  | 'runtime_error'
  | 'time_limit';

export interface IExerciseSubmission extends Document {
  userId: Types.ObjectId;
  lessonId?: Types.ObjectId | null;
  exerciseId?: string | null;
  sourceCode: string;
  stdin: string;
  standard: string;
  status: CodeExecutionStatus;
  stdout: string;
  stderr: string;
  compileOutput: string;
  executionTimeMs: number;
  memoryKb: number;
  isMock: boolean;
  passed?: boolean;
  passedTests?: number;
  totalTests?: number;
  results?: Array<{
    testId: string;
    descriptionAr: string;
    passed: boolean;
    actualOutput: string;
    isHidden: boolean;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const exerciseSubmissionSchema = new Schema<IExerciseSubmission>(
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
      default: null,
      index: true,
    },
    exerciseId: {
      type: String,
      trim: true,
      default: null,
    },
    sourceCode: { type: String, required: true, maxlength: 20000 },
    stdin: { type: String, default: '', maxlength: 4000 },
    standard: { type: String, default: 'C++17' },
    status: {
      type: String,
      enum: [
        'queued',
        'running',
        'accepted',
        'wrong_answer',
        'compile_error',
        'runtime_error',
        'time_limit',
      ],
      required: true,
    },
    stdout: { type: String, default: '' },
    stderr: { type: String, default: '' },
    compileOutput: { type: String, default: '' },
    executionTimeMs: { type: Number, default: 0 },
    memoryKb: { type: Number, default: 0 },
    isMock: { type: Boolean, default: false },
    passed: { type: Boolean, default: undefined },
    passedTests: { type: Number, default: undefined },
    totalTests: { type: Number, default: undefined },
    results: { type: Schema.Types.Mixed, default: [] },
  },
  {
    timestamps: true,
    collection: 'exerciseSubmissions',
  },
);

exerciseSubmissionSchema.index({ userId: 1, lessonId: 1, createdAt: -1 });

export const ExerciseSubmissionModel = mongoose.model<IExerciseSubmission>(
  'ExerciseSubmission',
  exerciseSubmissionSchema,
);
