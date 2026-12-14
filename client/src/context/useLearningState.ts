import { useContext } from 'react';
import {
  LearningStateContext,
  type LearningStateContextValue,
} from './learningStateStore';

export function useLearningState(): LearningStateContextValue {
  const ctx = useContext(LearningStateContext);
  if (!ctx) {
    throw new Error(
      'useLearningState must be used inside LearningStateProvider',
    );
  }
  return ctx;
}
