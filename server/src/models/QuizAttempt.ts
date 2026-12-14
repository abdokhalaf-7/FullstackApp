import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface QuizAnswerSubmission {
  questionId: string;
  selectedOptionId?: string;
  orderedIds?: string[];
  shortAnswer?: string;
  codeAnswer?: string;
  isCorrect: boolean;
  earnedPoints: number;
}

export interface IQuizAttempt extends Document {
  userId: Types.ObjectId;
  quizId: Types.ObjectId;
  lessonId: Types.ObjectId;
  answers: QuizAnswerSubmission[];
  score: number;
  totalPoints: number;
  earnedPoints: number;
  passed: boolean;
  submittedAt: Date;
}

const quizAttemptSchema = new Schema<IQuizAttempt>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    quizId: {
      type: Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
      index: true,
    },
    lessonId: {
      type: Schema.Types.ObjectId,
      ref: 'Lesson',
      required: true,
    },
    answers: { type: Schema.Types.Mixed, required: true },
    score: { type: Number, required: true, min: 0, max: 100 },
    totalPoints: { type: Number, required: true },
    earnedPoints: { type: Number, required: true },
    passed: { type: Boolean, required: true },
    submittedAt: { type: Date, default: Date.now, required: true },
  },
  {
    collection: 'quizAttempts',
  },
);

quizAttemptSchema.index({ userId: 1, quizId: 1, submittedAt: -1 });
quizAttemptSchema.index({ userId: 1, lessonId: 1 });

export const QuizAttemptModel = mongoose.model<IQuizAttempt>(
  'QuizAttempt',
  quizAttemptSchema,
);
