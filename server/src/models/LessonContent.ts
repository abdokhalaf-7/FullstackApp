import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface LessonSectionData {
  id: string;
  headingAr: string;
  bodyAr: string;
  codeExample?: {
    title: string;
    code: string;
    standard?: string;
  };
}

export interface VideoAssetData {
  provider: 'cloudinary' | 'external' | 'none';
  assetId?: string | null;
  publicId?: string | null;
  url?: string | null;
  thumbnailUrl?: string | null;
  title?: string;
  durationSeconds?: number;
  captionsUrl?: string | null;
  hasCaptions?: boolean;
}

export interface MemoryCellData {
  id: string;
  name: string;
  address: string;
  value: string | null;
  type: 'value' | 'pointer';
  highlight?: 'none' | 'active' | 'mutated' | 'target';
  pointsToId?: string;
}

export interface AnimationStepData {
  id: string;
  captionAr: string;
  highlightLine: number | null;
  cells: MemoryCellData[];
}

export interface AnimationBlockData {
  id: string;
  type: 'memory_visualization' | 'step_flow';
  title: string;
  code: string;
  steps: AnimationStepData[];
}

export interface CodeExampleData {
  id: string;
  title: string;
  description?: string;
  code: string;
  standard: string;
}

export interface PracticeTestCaseData {
  id: string;
  descriptionAr: string;
  harnessCode: string;
  expectedStdout: string;
  isHidden: boolean;
}

export interface ProblemSourceRef {
  sourceTrack: 'Basics' | 'Loops' | 'Functions';
  sourceLesson: string;
  sourceProblem: string;
  adaptationType: 'adapted' | 'extended' | 'supporting_trace';
}

export interface PracticeExerciseData {
  id: string;
  titleEn: string;
  titleAr: string;
  promptAr: string;
  difficulty: 'trace' | 'easy' | 'fix_bug' | 'function' | 'challenge';
  kind: 'trace' | 'fix_bug' | 'function_code';
  order: number;
  functionSignature?: string;
  starterCode: string;
  expectedStdout?: string;
  explanationAr: string;
  sampleCalls?: Array<{ input: string; expected: string }>;
  edgeCasesAr?: string[];
  testCases?: PracticeTestCaseData[];
  sourceRef?: ProblemSourceRef;
}

export interface ILessonContent extends Document {
  lessonId: Types.ObjectId;
  sections: LessonSectionData[];
  videoAsset: VideoAssetData;
  animationBlocks: AnimationBlockData[];
  codeExamples: CodeExampleData[];
  practiceExercises: PracticeExerciseData[];
  starterCode: string;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const lessonContentSchema = new Schema<ILessonContent>(
  {
    lessonId: {
      type: Schema.Types.ObjectId,
      ref: 'Lesson',
      required: true,
      unique: true,
      index: true,
    },
    sections: { type: Schema.Types.Mixed, default: [] },
    videoAsset: {
      type: Schema.Types.Mixed,
      default: { provider: 'none', hasCaptions: false, durationSeconds: 0 },
    },
    animationBlocks: { type: Schema.Types.Mixed, default: [] },
    codeExamples: { type: Schema.Types.Mixed, default: [] },
    practiceExercises: { type: Schema.Types.Mixed, default: [] },
    starterCode: {
      type: String,
      default:
        '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello C++" << endl;\n    return 0;\n}',
    },
    version: { type: Number, default: 1 },
  },
  {
    timestamps: true,
    collection: 'lessonContents',
  },
);

export const LessonContentModel = mongoose.model<ILessonContent>(
  'LessonContent',
  lessonContentSchema,
);
