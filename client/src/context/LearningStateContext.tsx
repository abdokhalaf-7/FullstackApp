import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { CAPSTONE_PROJECTS, INITIAL_UNITS } from '../data/mockCurriculum';
import { apiRequest } from '../lib/apiClient';
import type {
  CapstoneProjectSummary,
  TrackSummary,
  UnitSummary,
} from '../types/learning';
import {
  LearningStateContext,
  type LearningStateContextValue,
} from './learningStateStore';
import { useAuth } from './useAuth';

interface CurriculumApiResponse {
  tracks?: TrackSummary[];
  units: UnitSummary[];
  totalLessons: number;
  completedLessons: number;
  activeLessonSlug: string | null;
  projects: CapstoneProjectSummary[];
}

export function LearningStateProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  const [tracks, setTracks] = useState<TrackSummary[]>([]);
  const [units, setUnits] = useState<UnitSummary[]>(INITIAL_UNITS);
  const [projects, setProjects] =
    useState<CapstoneProjectSummary[]>(CAPSTONE_PROJECTS);
  const [completedCount, setCompletedCount] = useState<number>(28);
  const [totalCount, setTotalCount] = useState<number>(56);
  const [activeLessonSlug, setActiveLessonSlug] = useState<string>('pointers');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const applyCurriculum = useCallback((data: CurriculumApiResponse) => {
    if (data.tracks) setTracks(data.tracks);
    setUnits(data.units);
    setProjects(data.projects);
    setCompletedCount(data.completedLessons);
    setTotalCount(data.totalLessons);
    if (data.activeLessonSlug) {
      setActiveLessonSlug(data.activeLessonSlug);
    }
  }, []);

  const refreshCurriculum = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiRequest<CurriculumApiResponse>('/curriculum');
      applyCurriculum(data);
    } catch {
      setError('تعذر تحميل المنهج من الخادم. تأكد من تشغيل الـ API.');
    } finally {
      setIsLoading(false);
    }
  }, [applyCurriculum]);

  useEffect(() => {
    let active = true;
    apiRequest<CurriculumApiResponse>('/curriculum')
      .then((data) => {
        if (active) {
          applyCurriculum(data);
          setError(null);
        }
      })
      .catch(() => {
        if (active) {
          setError('تعذر تحميل المنهج من الخادم. تأكد من تشغيل الـ API.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyCurriculum, user?.id]);

  const value: LearningStateContextValue = {
    tracks,
    units,
    projects,
    completedCount,
    totalCount,
    activeLessonSlug,
    isLoading,
    error,
    refreshCurriculum,
    setActiveLessonSlug,
  };

  return (
    <LearningStateContext.Provider value={value}>
      {children}
    </LearningStateContext.Provider>
  );
}
