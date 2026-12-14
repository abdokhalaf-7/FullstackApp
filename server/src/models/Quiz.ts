import mongoose, { Schema, type Document, type Types } from 'mongoose';
import type { ContentStatus } from './Unit.js';

export type QuizQuestionType =
  | 'predict_output'
  | 'multiple_choice'
  | 'true_false'
  | 'fix_bug'
  | 'ordering'
  | 'short_answer'
  | 'function_code';

export interface QuizOptionData {
  id: string;
  label: string;
  isCodeOrValue?: boolean;
}

export interface QuizQuestionData {
  id: string;
  type: QuizQuestionType;
  badgeAr: string;
  headingAr: string;
  promptAr: string;
  codeSnippet?: string;
  options: QuizOptionData[];
  correctOptionId?: string;
  correctOrder?: string[];
  acceptedAnswers?: string[];
  functionSignature?: string;
  starterCode?: string;
  testCases?: Array<{
    id: string;
    descriptionAr: string;
    harnessCode: string;
    expectedStdout: string;
    isHidden: boolean;
  }>;
  isGateQuestion?: boolean;
  relatedSectionId?: string;
  explanationAr: string;
  points: number;
  difficulty: 'easy' | 'medium' | 'hard';
  order: number;
}

export interface IQuiz extends Document {
  lessonId: Types.ObjectId;
  title: string;
  passingScore: number;
  attemptsAllowed: number | null;
  status: ContentStatus;
  questions: QuizQuestionData[];
  createdAt: Date;
  updatedAt: Date;
}

const quizSchema = new Schema<IQuiz>(
  {
    lessonId: {
      type: Schema.Types.ObjectId,
      ref: 'Lesson',
      required: true,
      unique: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    passingScore: { type: Number, default: 60, min: 0, max: 100 },
    attemptsAllowed: { type: Number, default: null },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'published',
      required: true,
    },
    questions: { type: Schema.Types.Mixed, default: [] },
  },
  {
    timestamps: true,
  },
);

export const QuizModel = mongoose.model<IQuiz>('Quiz', quizSchema);
