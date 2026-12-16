import type { Language } from './i18n/translations';

export type ThemeMode = 'light' | 'dark';
export type GoalId = 'strength' | 'flexibility' | 'energy' | 'wellness';
export type ActivityId = 'pilates' | 'yoga' | 'walking' | 'strength' | 'mobility' | 'dance' | 'relaxation';
export type ExperienceId = 'beginner' | 'returning' | 'experienced';
export type BuiltInWorkoutId = keyof typeof import('./i18n/translations').translations.en.workoutTitles;
export type WorkoutId = BuiltInWorkoutId | `custom:${string}`;
export type WorkoutCategory = 'pilates' | 'yoga' | 'stretching' | 'walking' | 'dance' | 'strength' | 'lowImpact' | 'relaxation';
export type EquipmentId = 'none' | 'mat' | 'chair' | 'lightWeights';
export interface WorkoutInterval { name: string; seconds: number; kind?: 'move' | 'rest' }
export interface CustomWorkout {
  id: `custom:${string}`;
  title: { en: string; ar: string };
  description: { en: string; ar: string };
  category: WorkoutCategory;
  goal: GoalId;
  activity: ActivityId;
  minutes: number;
  equipment: EquipmentId[];
  languages: ('en' | 'ar')[];
  level: 'beginner' | 'intermediate' | 'all';
}

export interface MovementPreferences {
  goals: GoalId[];
  activities: ActivityId[];
  experience: ExperienceId;
  daysPerWeek: number;
}

export interface PlannedSession { id: string; workoutId: WorkoutId; date: string }
export interface CompletedSession { id: string; workoutId: WorkoutId; date: string }

export interface PersistedAppState {
  language: Language;
  theme: ThemeMode;
  preferredName: string;
  stepRecords: Record<string, number>;
  waterRecords: Record<string, { amount: number; unit: 'ml' | 'cup' }[]>;
  waterUnit: 'ml' | 'cup';
  reminderSettings: { enabled: boolean; types: ('movement' | 'water')[]; time: string };
  favoriteWorkoutIds: WorkoutId[];
  customWorkouts: CustomWorkout[];
  hasCompletedOnboarding: boolean;
  onboardingStep: number;
  preferences: MovementPreferences;
  onboardingDraft: MovementPreferences;
  plannedSessions: PlannedSession[];
  completedSessions: CompletedSession[];
}

export type AppTab = 'home' | 'explore' | 'planner' | 'progress' | 'profile';
