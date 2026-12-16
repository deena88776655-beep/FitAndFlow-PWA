import type { Language } from '../i18n/translations';
import type { ActivityId, CompletedSession, CustomWorkout, GoalId, MovementPreferences, PersistedAppState, PlannedSession, ThemeMode, WorkoutCategory, EquipmentId, WorkoutId } from '../types';

const STORAGE_KEY = 'fitflow-phase2-state';
const emptyPreferences: MovementPreferences = { goals: [], activities: [], experience: 'beginner', daysPerWeek: 3 };

function allowedArray<T extends string>(value: unknown, allowed: readonly T[]): T[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is T => typeof item === 'string' && allowed.includes(item as T));
}

function parsePlanned(value: unknown): PlannedSession[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is PlannedSession => Boolean(item) && typeof item === 'object' && typeof item.id === 'string' && typeof item.date === 'string' && typeof item.workoutId === 'string');
}

function parseCompleted(value: unknown): CompletedSession[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is CompletedSession => Boolean(item) && typeof item === 'object' && typeof item.id === 'string' && typeof item.date === 'string' && typeof item.workoutId === 'string');
}

function parseCustomWorkouts(value: unknown): CustomWorkout[] {
  if (!Array.isArray(value)) return [];
  const categories: WorkoutCategory[] = ['pilates', 'yoga', 'stretching', 'walking', 'dance', 'strength', 'lowImpact', 'relaxation'];
  const goals: GoalId[] = ['strength', 'flexibility', 'energy', 'wellness'];
  const activities: ActivityId[] = ['pilates', 'yoga', 'walking', 'strength', 'mobility', 'dance', 'relaxation'];
  const equipment: EquipmentId[] = ['none', 'mat', 'chair', 'lightWeights'];
  return value.filter((item): item is CustomWorkout => {
    if (!item || typeof item !== 'object') return false;
    const workout = item as Partial<CustomWorkout>;
    return typeof workout.id === 'string' && /^custom:[a-z0-9-]+$/.test(workout.id)
      && typeof workout.title?.en === 'string' && typeof workout.title?.ar === 'string'
      && typeof workout.description?.en === 'string' && typeof workout.description?.ar === 'string'
      && categories.includes(workout.category as WorkoutCategory) && goals.includes(workout.goal as GoalId) && activities.includes(workout.activity as ActivityId) && Number.isInteger(workout.minutes)
      && Number(workout.minutes) >= 5 && Number(workout.minutes) <= 60
      && Array.isArray(workout.equipment) && workout.equipment.every((item) => equipment.includes(item))
      && Array.isArray(workout.languages) && workout.languages.length > 0 && workout.languages.every((item) => item === 'en' || item === 'ar')
      && ['beginner', 'intermediate', 'all'].includes(String(workout.level));
  }).slice(0, 100);
}

function parsePreferences(value: unknown): MovementPreferences {
  if (!value || typeof value !== 'object') return emptyPreferences;
  const record = value as Record<string, unknown>;
  const experience = ['beginner', 'returning', 'experienced'].includes(String(record.experience)) ? record.experience as MovementPreferences['experience'] : 'beginner';
  const days = Number(record.daysPerWeek);
  return {
    goals: allowedArray<GoalId>(record.goals, ['strength', 'flexibility', 'energy', 'wellness']),
    activities: allowedArray<ActivityId>(record.activities, ['pilates', 'yoga', 'walking', 'strength', 'mobility', 'dance', 'relaxation']),
    experience,
    daysPerWeek: Number.isInteger(days) ? Math.max(1, Math.min(7, days)) : 3,
  };
}

export function makeInitialState(): PersistedAppState {
  const fallbackLanguage: Language = safeGet('fitflow-language') === 'ar' ? 'ar' : 'en';
  const fallbackTheme: ThemeMode = safeGet('fitflow-theme') === 'dark' ? 'dark' : 'light';
  try {
    const raw = safeGet(STORAGE_KEY);
    if (!raw) return { language: fallbackLanguage, theme: fallbackTheme, preferredName: '', stepRecords: {}, waterRecords: {}, waterUnit: 'ml', reminderSettings: { enabled: false, types: [], time: '09:00' }, favoriteWorkoutIds: [], customWorkouts: [], hasCompletedOnboarding: false, onboardingStep: 1, preferences: emptyPreferences, onboardingDraft: emptyPreferences, plannedSessions: [], completedSessions: [] };
    const saved = JSON.parse(raw) as Partial<PersistedAppState>;
    const preferences = parsePreferences(saved.preferences);
    const customWorkouts = parseCustomWorkouts(saved.customWorkouts);
    const isKnownWorkout = (id: string) => id in workoutLookup || customWorkouts.some((item) => item.id === id);
    return {
      language: saved.language === 'ar' ? 'ar' : 'en',
      theme: saved.theme === 'dark' ? 'dark' : 'light',
      preferredName: typeof saved.preferredName === 'string' ? saved.preferredName.slice(0, 40) : '',
      stepRecords: saved.stepRecords && typeof saved.stepRecords === 'object' ? saved.stepRecords : {},
      waterRecords: saved.waterRecords && typeof saved.waterRecords === 'object' ? saved.waterRecords : {},
      waterUnit: saved.waterUnit === 'cup' ? 'cup' : 'ml',
      reminderSettings: saved.reminderSettings && typeof saved.reminderSettings === 'object' ? saved.reminderSettings : { enabled: false, types: [], time: '09:00' },
      favoriteWorkoutIds: Array.isArray(saved.favoriteWorkoutIds) ? saved.favoriteWorkoutIds.filter((id): id is WorkoutId => typeof id === 'string' && isKnownWorkout(id)) : [],
      customWorkouts,
      hasCompletedOnboarding: Boolean(saved.hasCompletedOnboarding),
      onboardingStep: Math.max(1, Math.min(4, Number(saved.onboardingStep) || 1)),
      preferences,
      onboardingDraft: parsePreferences(saved.onboardingDraft ?? saved.preferences),
      plannedSessions: parsePlanned(saved.plannedSessions).filter((item) => isKnownWorkout(item.workoutId)),
      completedSessions: parseCompleted(saved.completedSessions).filter((item) => isKnownWorkout(item.workoutId)),
    };
  } catch {
    return { language: fallbackLanguage, theme: fallbackTheme, preferredName: '', stepRecords: {}, waterRecords: {}, waterUnit: 'ml', reminderSettings: { enabled: false, types: [], time: '09:00' }, favoriteWorkoutIds: [], customWorkouts: [], hasCompletedOnboarding: false, onboardingStep: 1, preferences: emptyPreferences, onboardingDraft: emptyPreferences, plannedSessions: [], completedSessions: [] };
  }
}

const workoutLookup: Record<string, true> = { steadyStrength: true, morningMobility: true, walkReset: true, pilatesFlow: true, gentleYoga: true, coreBasics: true, easyDance: true, lowImpactFlow: true, windDown: true };

function safeGet(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function saveAppState(state: PersistedAppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    localStorage.setItem('fitflow-language', state.language);
    localStorage.setItem('fitflow-theme', state.theme);
  } catch { /* The app remains usable in storage-restricted browser sessions. */ }
}
