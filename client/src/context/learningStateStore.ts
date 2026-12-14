import { createContext } from 'react';
import type {
  CapstoneProjectSummary,
  TrackSummary,
  UnitSummary,
} from '../types/learning';

export interface LearningStateContextValue {
  tracks: TrackSummary[];
  units: UnitSummary[];
  projects: CapstoneProjectSummary[];
  completedCount: number;
  totalCount: number;
  activeLessonSlug: string;
  isLoading: boolean;
  error: string | null;
  refreshCurriculum: () => Promise<void>;
  setActiveLessonSlug: (slug: string) => void;
}

export const LearningStateContext =
  createContext<LearningStateContextValue | null>(null);
