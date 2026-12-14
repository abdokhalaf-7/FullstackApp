export type LessonStatus = 'completed' | 'current' | 'upcoming' | 'locked';
export type ContentStatus = 'draft' | 'published' | 'archived';
export type CompletionPolicy =
  | 'manual'
  | 'video_or_manual'
  | 'quiz_required'
  | 'practice_and_gate';

export interface TrackSummary {
  id: string;
  slug: string;
  titleEn: string;
  titleAr: string;
  description: string;
  order: number;
  badgeColor?: string;
}

export interface LessonProgressSnapshot {
  status: 'not_started' | 'in_progress' | 'completed';
  lastPositionSeconds: number;
  videoCompleted: boolean;
  completedExercises?: string[];
  quizPassed: boolean;
  gatePassed?: boolean;
  completedAt?: string | null;
}

export interface LessonSummary {
  id: string;
  trackSlug?: string;
  lessonNumber: number;
  unitId: string;
  slug: string;
  title: string;
  shortTitle?: string;
  order?: number;
  estimatedMinutes: number;
  contentTags: string;
  completionPolicy?: CompletionPolicy;
  requiredPracticeCount?: number;
  status: LessonStatus;
  progress?: LessonProgressSnapshot;
}

export interface UnitSummary {
  id: string;
  trackSlug?: string;
  order: number;
  title: string;
  slug: string;
  description?: string;
  lessons: LessonSummary[];
}

export interface CapstoneProjectSummary {
  id: string;
  itemNumber: number;
  order?: number;
  title: string;
  slug: string;
  summary: string;
  skills: string[];
}

export interface MemoryCellState {
  id: string;
  name: string;
  address: string;
  value: string | null;
  type: 'value' | 'pointer';
  highlight?: 'none' | 'active' | 'mutated' | 'target';
  pointsToId?: string;
}

export interface AnimationStep {
  id: string;
  captionAr: string;
  highlightLine: number | null;
  cells: MemoryCellState[];
}

export interface MemoryAnimationBlock {
  id?: string;
  type: 'memory_visualization' | 'step_flow';
  title: string;
  code: string;
  steps: AnimationStep[];
}

export interface LessonSection {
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

export interface PracticeExercise {
  id: string;
  titleEn: string;
  titleAr: string;
  promptAr: string;
  difficulty: 'trace' | 'easy' | 'fix_bug' | 'function' | 'challenge';
  kind: 'trace' | 'fix_bug' | 'function_code';
  order: number;
  functionSignature?: string;
  starterCode: string;
  explanationAr: string;
  sampleCalls?: Array<{ input: string; expected: string }>;
  edgeCasesAr?: string[];
  sourceRef?: {
    sourceTrack: 'Basics' | 'Loops' | 'Functions';
    sourceLesson: string;
    sourceProblem: string;
    adaptationType: 'adapted' | 'extended' | 'supporting_trace';
  };
  visibleTestCount?: number;
  totalTestCount?: number;
  visibleTests?: Array<{ id: string; descriptionAr: string }>;
}

export interface LessonDetail {
  id: string;
  trackSlug?: string;
  lessonNumber: number;
  unitId?: string;
  unitNumber: number;
  unitTitle: string;
  slug: string;
  title: string;
  shortTitle?: string;
  estimatedMinutes: number;
  objectives?: string[];
  completionPolicy?: CompletionPolicy;
  requiredPracticeCount?: number;
  videoAsset: VideoAssetData;
  animationBlocks: MemoryAnimationBlock[];
  sections: LessonSection[];
  codeExamples?: Array<{
    id: string;
    title: string;
    description?: string;
    code: string;
    standard: string;
  }>;
  practiceExercises?: PracticeExercise[];
  starterCode?: string;
  hasQuiz?: boolean;
  prevLessonSlug: string | null;
  nextLessonSlug: string | null;
  progress?: LessonProgressSnapshot;
}

export type QuizQuestionType =
  | 'predict_output'
  | 'multiple_choice'
  | 'true_false'
  | 'fix_bug'
  | 'ordering'
  | 'short_answer'
  | 'function_code';

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  badgeAr: string;
  headingAr: string;
  promptAr: string;
  codeSnippet?: string;
  options: {
    id: string;
    label: string;
    isCodeOrValue?: boolean;
  }[];
  correctOptionId?: string;
  correctOrder?: string[];
  acceptedAnswers?: string[];
  functionSignature?: string;
  starterCode?: string;
  isGateQuestion?: boolean;
  relatedSectionId?: string;
  visibleTests?: Array<{ id: string; descriptionAr: string }>;
  explanationAr?: string;
  points?: number;
  difficulty?: 'easy' | 'medium' | 'hard';
  order?: number;
}

export interface LessonQuiz {
  id: string;
  lessonId?: string;
  lessonSlug: string;
  lessonTitle: string;
  trackSlug?: string;
  completionPolicy?: CompletionPolicy;
  requiredPracticeCount?: number;
  completedExercisesCount?: number;
  title?: string;
  passingScore: number;
  attemptsAllowed?: number | null;
  questions: QuizQuestion[];
}
