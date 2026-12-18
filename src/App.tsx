import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createTranslator, translations, type Language, type TranslationKey } from './i18n/translations';
import { activityIds, equipmentIds, experienceIds, goalIds, safeMovementNotes, workoutCategories, workouts, type Workout } from './data/catalog';
import { makeInitialState, saveAppState } from './lib/persistence';
import { palettes } from './theme/themes';
import type { ActivityId, AppTab, CompletedSession, CustomWorkout, EquipmentId, GoalId, MovementPreferences, PersistedAppState, ThemeMode, WorkoutCategory, WorkoutId } from './types';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { AuthScreen, passwordResetEnabled, publicRegistrationEnabled, type AuthMode } from './components/AuthScreen';
import { AdminDashboard } from './components/AdminDashboard';
import { HelpImprove } from './components/HelpImprove';
import type { User } from '@supabase/supabase-js';

const logoUrl = `${import.meta.env.BASE_URL}assets/fit-flow-ribbon.png`;
const APP_VERSION = '1.2.0';
const accountDeletionReady = import.meta.env.VITE_ACCOUNT_DELETION_ENABLED === 'true';
const goalColors: Record<GoalId, string> = { strength: 'var(--primary)', flexibility: 'var(--lilac)', energy: 'var(--mint)', wellness: 'var(--blush)' };

type IconName = 'home' | 'explore' | 'planner' | 'progress' | 'profile' | 'back' | 'next' | 'check' | 'strength' | 'flexibility' | 'energy' | 'wellness' | 'pilates' | 'yoga' | 'walking' | 'mobility' | 'dance' | 'relaxation' | 'clock' | 'plus' | 'minus' | 'close' | 'calendar' | 'steps' | 'water' | 'mood' | 'sleep' | 'garden' | 'nutrition';

function Icon({ name, size = 21 }: { name: IconName; size?: number }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const shapes: Record<IconName, ReactNode> = {
    home: <><path d="m3.5 10.5 8.5-7 8.5 7v9a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z" {...common}/><path d="M9 21v-7h6v7" {...common}/></>,
    explore: <><circle cx="12" cy="12" r="9" {...common}/><path d="m15.7 8.3-2.5 5-4.9 2.4 2.4-4.9z" {...common}/></>,
    planner: <><rect x="3" y="5" width="18" height="16" rx="3" {...common}/><path d="M7 3v4m10-4v4M3 10h18m-13 4h2m3 0h2m-7 3h2" {...common}/></>,
    progress: <><path d="M4 19V5m0 14h17" {...common}/><path d="m7 15 4-4 3 2 6-7" {...common}/></>,
    profile: <><circle cx="12" cy="8" r="3.5" {...common}/><path d="M4.5 20a7.5 7.5 0 0 1 15 0" {...common}/></>,
    back: <><path d="m15 18-6-6 6-6" {...common}/><path d="M9 12h11" {...common}/></>,
    next: <><path d="m9 18 6-6-6-6" {...common}/><path d="M4 12h11" {...common}/></>,
    check: <path d="m5 12 4 4L19 6" {...common}/>,
    strength: <><path d="M4 9v6m4-9v12m8-12v12m4-9v6M8 12h8" {...common}/></>,
    flexibility: <><path d="M12 4c-3 1-5 3-5 6 0 2 1 3 2 4-2 1-3 3-3 6m6-16c3 1 5 3 5 6 0 2-1 3-2 4 2 1 3 3 3 6m-9-8h6" {...common}/></>,
    energy: <path d="m13 2-9 12h7l-1 8 10-13h-7z" {...common}/>,
    wellness: <><path d="M20.8 8.8c0 5.4-8.8 11-8.8 11s-8.8-5.6-8.8-11A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.8 2.4Z" {...common}/><path d="M8 12h2l1-2 2 4 1-2h2" {...common}/></>,
    pilates: <><circle cx="12" cy="5" r="2" {...common}/><path d="m9 10 3 2 3-2m-3-3v8m-5 5 5-5 5 5" {...common}/></>,
    yoga: <><circle cx="12" cy="4" r="2" {...common}/><path d="M12 7v5m0-3L6 7m6 2 6-2M8 12l-3 5m11-5 3 5m-11-1 4 3 4-3" {...common}/></>,
    walking: <><circle cx="14" cy="4" r="2" {...common}/><path d="m12 8-3 4-4 2m7-6 3 4 4 2m-8-2-1 5-4 4m5-4 4 4" {...common}/></>,
    mobility: <><path d="M5 12h14M8 7l-4 5 4 5m8-10 4 5-4 5" {...common}/></>,
    dance: <><circle cx="12" cy="5" r="2" {...common}/><path d="m10 9 3 2 3-2m-4-1-3 4-4 1m8-3 3 4 3 1m-9-1-2 7m7-7 3 6" {...common}/></>,
    relaxation: <><path d="M12 21v-8m0 4C6 17 4 13 4 8c5 0 8 2 8 8Zm0-5c0-5 3-8 8-8 0 5-2 8-8 8Z" {...common}/></>,
    clock: <><circle cx="12" cy="12" r="9" {...common}/><path d="M12 7v5l3 2" {...common}/></>,
    plus: <><path d="M12 5v14m-7-7h14" {...common}/></>,
    minus: <path d="M5 12h14" {...common}/>,
    close: <><path d="m6 6 12 12M18 6 6 18" {...common}/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3" {...common}/><path d="M7 3v4m10-4v4M3 10h18" {...common}/></>,
    steps: <><path d="M7.2 4.5c1.4 0 2.4 1.7 2.4 4s-.9 4-2.4 4-2.4-1.7-2.4-4 1-4 2.4-4Zm9.6 7c1.4 0 2.4 1.7 2.4 4s-1 4-2.4 4-2.4-1.7-2.4-4 1-4 2.4-4Z" {...common}/><path d="m9 13 2.4 2m1.2-7-2 2" {...common}/></>,
    water: <><path d="M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11Z" {...common}/><path d="M9 15a3 3 0 0 0 3 3" {...common}/></>,
    mood: <><circle cx="12" cy="12" r="9" {...common}/><path d="M8 14s1.3 2 4 2 4-2 4-2M9 9h.01M15 9h.01" {...common}/></>,
    sleep: <path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z" {...common}/>,
    garden: <><path d="M12 21v-9m0 3C6 15 4 11 4 7c5 0 8 2 8 8Zm0-3c0-5 3-8 8-8 0 5-2 8-8 8Z" {...common}/></>,
    nutrition: <><path d="M12 21c-4.6-2.7-7-6.8-7-11a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 4.2-2.4 8.3-7 11Z" {...common}/><path d="M12 7c.4-2.2 1.8-3.7 4-4" {...common}/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24">{shapes[name]}</svg>;
}

const tabs: { id: AppTab; icon: IconName; label: TranslationKey }[] = [
  { id: 'home', icon: 'home', label: 'navHome' }, { id: 'explore', icon: 'explore', label: 'navExplore' },
  { id: 'planner', icon: 'planner', label: 'navPlanner' }, { id: 'progress', icon: 'progress', label: 'navProgress' }, { id: 'profile', icon: 'profile', label: 'navProfile' },
];

function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function dateFromKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function mondayOf(date: Date): Date {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  return day;
}

function dateLabel(key: string, language: Language, options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'short', day: 'numeric' }): string {
  const locale = language === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US';
  return new Intl.DateTimeFormat(locale, options).format(dateFromKey(key));
}

function createLocalId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

type WorkoutItem = Workout | CustomWorkout;

function intervalPlanFor(workout: WorkoutItem) {
  if ('intervals' in workout) return workout.intervals;
  const total = workout.minutes * 60;
  const warmup = Math.round(total * 0.1);
  const rest = Math.max(30, Math.round(total * 0.05));
  const movementOne = Math.round(total * 0.4);
  return [
    { name: 'warmup', seconds: warmup, kind: 'move' as const },
    { name: 'movementOne', seconds: movementOne, kind: 'move' as const },
    { name: 'restBreak', seconds: rest, kind: 'rest' as const },
    { name: 'movementTwo', seconds: total - warmup - movementOne - rest, kind: 'move' as const },
  ];
}

function goalForCategory(category: WorkoutCategory): GoalId {
  if (category === 'strength') return 'strength';
  if (category === 'stretching' || category === 'yoga') return 'flexibility';
  if (category === 'walking' || category === 'dance') return 'energy';
  return 'wellness';
}

function activityForCategory(category: WorkoutCategory): ActivityId {
  if (category === 'pilates' || category === 'yoga' || category === 'walking' || category === 'strength' || category === 'dance' || category === 'relaxation') return category;
  return 'mobility';
}

export function App() {
  const [data, setData] = useState<PersistedAppState>(makeInitialState);
  const [screen, setScreen] = useState<'welcome' | 'onboarding' | 'app'>(() => makeInitialState().hasCompletedOnboarding ? 'app' : 'welcome');
  const [tab, setTab] = useState<AppTab>('home');
  const [onboardingReturnTab, setOnboardingReturnTab] = useState<AppTab>('home');
  const [calendarMode, setCalendarMode] = useState<'week' | 'month'>('week');
  const [calendarCursor, setCalendarCursor] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => localDateKey(new Date()));
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<WorkoutId | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<WorkoutCategory | 'all'>('all');
  const [durationFilter, setDurationFilter] = useState<'all' | 'short' | 'medium' | 'long'>('all');
  const [experienceFilter, setExperienceFilter] = useState<'all' | 'beginner' | 'intermediate'>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentId | 'all'>('all');
  const [contentLanguageFilter, setContentLanguageFilter] = useState<'all' | Language>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [customTitleEn, setCustomTitleEn] = useState('');
  const [customTitleAr, setCustomTitleAr] = useState('');
  const [customDescriptionEn, setCustomDescriptionEn] = useState('');
  const [customDescriptionAr, setCustomDescriptionAr] = useState('');
  const [customCategory, setCustomCategory] = useState<WorkoutCategory>('stretching');
  const [customMinutes, setCustomMinutes] = useState('15');
  const [customEquipment, setCustomEquipment] = useState<EquipmentId[]>(['none']);
  const [customLevel, setCustomLevel] = useState<'beginner' | 'intermediate' | 'all'>('beginner');
  const [timerIndex, setTimerIndex] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const [notice, setNotice] = useState('');
  const [availableUpdate, setAvailableUpdate] = useState<{ registration: ServiceWorkerRegistration; version: string } | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [accountDisplayName, setAccountDisplayName] = useState('');
  const [accountBusy, setAccountBusy] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const reloadAfterUpdate = useRef(false);
  const [stepInput, setStepInput] = useState('');
  const [waterInput, setWaterInput] = useState(() => makeInitialState().waterUnit === 'cup' ? '1' : '250');
  const language = data.language;
  const t = useMemo(() => createTranslator(language), [language]);
  const copy = translations[language];
  const draft = data.onboardingDraft;
  const allWorkouts: WorkoutItem[] = [...workouts, ...data.customWorkouts];
  const selectedWorkout = selectedWorkoutId ? allWorkouts.find((item) => item.id === selectedWorkoutId) ?? null : null;
  const timerPlan = useMemo(() => selectedWorkout ? intervalPlanFor(selectedWorkout) : [], [selectedWorkoutId, data.customWorkouts]);
  const todayKey = localDateKey(new Date());
  const hour = new Date().getHours();
  const greeting = hour < 12 ? t('goodMorning') : hour < 17 ? t('goodAfternoon') : t('goodEvening');
  const personalizedGreeting = data.preferredName ? `${greeting}${language === 'ar' ? '، ' : ', '}${data.preferredName}!` : greeting;
  const weekStart = localDateKey(mondayOf(new Date()));
  const monthStart = `${todayKey.slice(0, 7)}-01`;
  const thisWeekCompletions = data.completedSessions.filter((item) => item.date >= weekStart && item.date <= todayKey);
  const thisMonthCompletions = data.completedSessions.filter((item) => item.date >= monthStart && item.date <= todayKey);
  const activeDaysThisWeek = new Set(thisWeekCompletions.map((item) => item.date)).size;

  function findWorkout(id: WorkoutId): WorkoutItem | undefined { return allWorkouts.find((item) => item.id === id); }
  function workoutTitle(id: WorkoutId): string {
    const custom = data.customWorkouts.find((item) => item.id === id);
    return custom ? custom.title[language] : copy.workoutTitles[id as keyof typeof copy.workoutTitles];
  }
  function workoutDescription(id: WorkoutId): string {
    const custom = data.customWorkouts.find((item) => item.id === id);
    return custom ? custom.description[language] || t('safeMovement') : copy.workoutDescriptions[id as keyof typeof copy.workoutDescriptions];
  }

  useEffect(() => { saveAppState(data); }, [data]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.auth.getSession().then(({ data: sessionData }) => {
      if (active) { setAuthUser(sessionData.session?.user ?? null); setAuthReady(true); }
    }).catch(() => { if (active) setAuthReady(true); });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      setAuthUser(session?.user ?? null);
      setAuthReady(true);
      if (!session?.user) setAdminOpen(false);
      if (event === 'PASSWORD_RECOVERY' && passwordResetEnabled) setAuthMode('recovery');
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!authUser || !supabase) { setAccountDisplayName(''); return; }
    const client = supabase;
    let active = true;
    void client.from('profiles').select('display_name').maybeSingle().then(async ({ data: profile, error }) => {
      if (!active) return;
      if (error) { setNotice(language === 'ar' ? 'تعذر تحميل اسم الحساب. جرّب بعدين.' : 'Could not load your account name. Please try again later.'); return; }
      let name = profile?.display_name ?? '';
      const signupName = typeof authUser.user_metadata?.display_name === 'string' ? authUser.user_metadata.display_name.trim().slice(0, 40) : '';
      if (!name && signupName) {
        const { error: updateError } = await client.from('profiles').update({ display_name: signupName });
        if (!updateError) name = signupName;
      }
      setAccountDisplayName(name);
      if (name && !data.preferredName) setData((current) => current.preferredName ? current : ({ ...current, preferredName: name }));
    });
    return () => { active = false; };
  }, [authUser?.id]);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
    let disposed = false;
    let registration: ServiceWorkerRegistration | null = null;
    const announceWaitingWorker = (current: ServiceWorkerRegistration) => {
      const worker = current.waiting;
      if (!worker || !navigator.serviceWorker.controller) return;
      worker.postMessage({ type: 'GET_UPDATE_INFO' });
    };
    const handleWorkerMessage = (event: MessageEvent<{ type?: string; version?: string }>) => {
      if (event.data?.type !== 'UPDATE_INFO' || !registration || !event.data.version) return;
      let deferredVersion = null;
      try { deferredVersion = localStorage.getItem('fitflow-update-deferred-version'); } catch { /* Update notices still work when local storage is unavailable. */ }
      if (deferredVersion !== event.data.version) setAvailableUpdate({ registration, version: event.data.version });
    };
    const handleControllerChange = () => {
      if (!reloadAfterUpdate.current) return;
      reloadAfterUpdate.current = false;
      window.location.reload();
    };
    const checkForUpdates = () => {
      if (document.visibilityState === 'visible') void registration?.update().catch(() => undefined);
    };
    navigator.serviceWorker.addEventListener('message', handleWorkerMessage);
    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    const onVisible = () => checkForUpdates();
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    const periodicCheck = window.setInterval(checkForUpdates, 30 * 60 * 1000);
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then((current) => {
      if (disposed) return;
      registration = current;
      announceWaitingWorker(current);
      current.addEventListener('updatefound', () => {
        const installing = current.installing;
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'installed') announceWaitingWorker(current);
        });
      });
      checkForUpdates();
    }).catch((error: unknown) => console.error('Service worker registration failed:', error));
    return () => {
      disposed = true;
      window.clearInterval(periodicCheck);
      navigator.serviceWorker.removeEventListener('message', handleWorkerMessage);
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  useEffect(() => {
    if (!selectedWorkout) { setTimerRunning(false); return; }
    const plan = intervalPlanFor(selectedWorkout);
    setTimerIndex(0);
    setTimerSeconds(plan[0]?.seconds ?? 0);
    setTimerRunning(false);
  }, [selectedWorkoutId]);

  useEffect(() => {
    if (!timerRunning) return;
    const intervalId = window.setInterval(() => setTimerSeconds((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearInterval(intervalId);
  }, [timerRunning]);

  useEffect(() => {
    if (!timerRunning || timerSeconds > 0) return;
    if (timerIndex < timerPlan.length - 1) {
      const nextIndex = timerIndex + 1;
      setTimerIndex(nextIndex);
      setTimerSeconds(timerPlan[nextIndex].seconds);
      if (soundEnabled) playSoundCue();
      if (voiceEnabled) speakInterval(timerPlan[nextIndex].name);
    } else {
      setTimerRunning(false);
    }
  }, [timerRunning, timerSeconds, timerIndex, timerPlan, soundEnabled, voiceEnabled]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.dataset.theme = data.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', palettes[data.theme].background);
  }, [language, data.theme]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(''), 2600);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  function setLanguage(next: Language) { setData((current) => ({ ...current, language: next })); }
  function setTheme(next: ThemeMode) { setData((current) => ({ ...current, theme: next })); }

  function beginOnboarding(returnTab: AppTab = 'home') {
    setOnboardingReturnTab(returnTab);
    setSelectedWorkoutId(null);
    setData((current) => ({ ...current, onboardingStep: current.hasCompletedOnboarding ? 1 : current.onboardingStep, onboardingDraft: current.hasCompletedOnboarding ? current.preferences : current.onboardingDraft }));
    setScreen('onboarding');
  }

  function updateDraft(update: (current: MovementPreferences) => MovementPreferences) {
    setData((current) => ({ ...current, onboardingDraft: update(current.onboardingDraft) }));
  }

  function toggleGoal(goal: GoalId) {
    updateDraft((current) => ({ ...current, goals: current.goals.includes(goal) ? current.goals.filter((item) => item !== goal) : [...current.goals, goal] }));
  }

  function toggleActivity(activity: ActivityId) {
    updateDraft((current) => ({ ...current, activities: current.activities.includes(activity) ? current.activities.filter((item) => item !== activity) : [...current.activities, activity] }));
  }

  function goBackOnboarding() {
    if (data.onboardingStep > 1) setData((current) => ({ ...current, onboardingStep: current.onboardingStep - 1 }));
    else setScreen(data.hasCompletedOnboarding ? 'app' : 'welcome');
  }

  function finishOnboarding() {
    setData((current) => ({ ...current, hasCompletedOnboarding: true, preferences: current.onboardingDraft, onboardingStep: 1, reminderSettings: { ...current.reminderSettings, enabled: false } }));
    setTab(onboardingReturnTab);
    setScreen('app');
    setNotice(t('preferencesSaved'));
  }

  function openWorkout(id: WorkoutId) { setSelectedWorkoutId(id); setTab('explore'); }

  function addWorkoutToPlan(id: WorkoutId) {
    setData((current) => {
      if (current.plannedSessions.some((item) => item.date === selectedDate && item.workoutId === id)) return current;
      return { ...current, plannedSessions: [...current.plannedSessions, { id: createLocalId(), workoutId: id, date: selectedDate }] };
    });
    setNotice(t('addedToPlan'));
  }

  function removePlanned(id: string) {
    setData((current) => ({ ...current, plannedSessions: current.plannedSessions.filter((item) => item.id !== id) }));
  }

  function removeCompleted(id: string) {
    setData((current) => ({ ...current, completedSessions: current.completedSessions.filter((item) => item.id !== id) }));
  }

  function logWorkout(id: WorkoutId) {
    const completion: CompletedSession = { id: createLocalId(), workoutId: id, date: localDateKey(new Date()) };
    setData((current) => ({ ...current, completedSessions: [completion, ...current.completedSessions] }));
    setNotice(t('loggedComplete'));
  }

  function toggleFavorite(id: WorkoutId) {
    setData((current) => ({ ...current, favoriteWorkoutIds: current.favoriteWorkoutIds.includes(id) ? current.favoriteWorkoutIds.filter((item) => item !== id) : [...current.favoriteWorkoutIds, id] }));
  }

  function toggleCustomEquipment(id: EquipmentId) {
    setCustomEquipment((current) => id === 'none' ? ['none'] : current.includes(id) ? current.filter((item) => item !== id) : [...current.filter((item) => item !== 'none'), id]);
  }

  function saveCustomWorkout() {
    const titleEn = customTitleEn.trim();
    const titleAr = customTitleAr.trim();
    if (!titleEn || !titleAr) return;
    const minutes = Math.max(5, Math.min(60, Math.floor(Number(customMinutes) || 15)));
    const workout: CustomWorkout = {
      id: `custom:${createLocalId()}`,
      title: { en: titleEn.slice(0, 60), ar: titleAr.slice(0, 60) },
      description: { en: customDescriptionEn.trim().slice(0, 240), ar: customDescriptionAr.trim().slice(0, 240) },
      category: customCategory,
      goal: goalForCategory(customCategory),
      activity: activityForCategory(customCategory),
      minutes,
      equipment: customEquipment.length ? customEquipment : ['none'],
      languages: ['en', 'ar'],
      level: customLevel,
    };
    setData((current) => ({ ...current, customWorkouts: [...current.customWorkouts, workout] }));
    setBuilderOpen(false);
    setSearch('');
    setNotice(t('customSaved'));
  }

  function advanceTimer() {
    if (!timerPlan.length) return;
    if (timerIndex >= timerPlan.length - 1) { setTimerRunning(false); setTimerSeconds(0); return; }
    const nextIndex = timerIndex + 1;
    setTimerIndex(nextIndex);
    setTimerSeconds(timerPlan[nextIndex].seconds);
    if (soundEnabled) playSoundCue();
    if (voiceEnabled) speakInterval(timerPlan[nextIndex].name);
  }

  function goToRest() {
    const nextRest = timerPlan.findIndex((item, index) => index > timerIndex && item.kind === 'rest');
    const restIndex = nextRest >= 0 ? nextRest : timerPlan.findIndex((item) => item.kind === 'rest');
    if (restIndex >= 0) { setTimerIndex(restIndex); setTimerSeconds(timerPlan[restIndex].seconds); setTimerRunning(false); }
  }

  function speakInterval(name: string) {
    if (!('speechSynthesis' in window)) return;
    const message = `${t(name as TranslationKey)}. ${safeMovementNotes[name as keyof typeof safeMovementNotes]?.[language] ?? t('safeMovement')}`;
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = language === 'ar' ? 'ar-SA' : 'en-US';
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  function playSoundCue() {
    const context = audioContextRef.current;
    if (!context) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 660;
    gain.gain.value = 0.045;
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.11);
  }

  function toggleSound() {
    const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioContextRef.current) audioContextRef.current = new AudioContextClass();
    void audioContextRef.current.resume();
    setSoundEnabled((enabled) => !enabled);
    playSoundCue();
  }

  function savePreferredName(value: string) {
    setData((current) => ({ ...current, preferredName: value.trim().slice(0, 40) }));
    setNotice(t('nameSaved'));
  }

  async function saveAccountName() {
    if (!supabase || !authUser) return;
    const clean = accountDisplayName.trim().slice(0, 40);
    if (!clean) { setNotice(language === 'ar' ? 'اكتب اسم من حرف إلى ٤٠ حرف.' : 'Enter a name between 1 and 40 characters.'); return; }
    setAccountBusy(true);
    const { data: savedProfile, error } = await supabase.from('profiles').update({ display_name: clean }).select('display_name').maybeSingle();
    setAccountBusy(false);
    if (error || !savedProfile) { setNotice(language === 'ar' ? 'ما لقينا ملف الحساب عشان نحفظ الاسم. حدّث إعدادات الحساب وجرّب مرة ثانية.' : 'Could not find your account profile to save this name. Refresh the account setup and try again.'); return; }
    setAccountDisplayName(clean);
    setData((current) => ({ ...current, preferredName: clean }));
    setNotice(language === 'ar' ? 'حفظنا اسم حسابك.' : 'Account name saved.');
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) setNotice(language === 'ar' ? 'ما قدرنا نسجّل خروجك. جرّب مرة ثانية.' : 'Could not sign out. Please try again.');
    else { setAuthUser(null); setAdminOpen(false); setNotice(language === 'ar' ? 'سجّلت خروجك، وسجلاتك على الجهاز.' : 'Signed out. Your local records are still on this device.'); }
  }

  async function deleteAccount() {
    if (!supabase || !authUser || !accountDeletionReady) return;
    const confirmed = window.confirm(language === 'ar'
      ? 'بنحذف حسابك وبريدك من خدمة الحسابات. سجلاتك الصحية والتمارين المحفوظة على هالجهاز ما راح تنحذف. متأكد؟'
      : 'This deletes your account and email from the account service. Health and workout records saved on this device will remain. Continue?');
    if (!confirmed) return;
    setAccountBusy(true);
    const { error } = await supabase.functions.invoke('delete-account', { body: {} });
    if (error) {
      setAccountBusy(false);
      setNotice(language === 'ar' ? 'حذف الحساب يحتاج إعداد آمن من جهة الخادم قبل تفعيله.' : 'Account deletion needs a secure server setup before it can be used.');
      return;
    }
    await supabase.auth.signOut({ scope: 'local' });
    setAuthUser(null);
    setAdminOpen(false);
    setAccountBusy(false);
    setNotice(language === 'ar' ? 'انحذف حسابك. سجلات جهازك بقيت مثل ما هي.' : 'Your account was deleted. Device records remain unchanged.');
  }

  function saveSteps() {
    const amount = Math.max(0, Math.floor(Number(stepInput)));
    if (!Number.isFinite(amount)) return;
    setData((current) => ({ ...current, stepRecords: { ...current.stepRecords, [todayKey]: amount } }));
    setNotice(t('stepsSaved'));
  }

  function addWater() {
    const amount = Math.max(1, Number(waterInput));
    if (!Number.isFinite(amount)) return;
    const entry = { amount, unit: data.waterUnit } as const;
    setData((current) => ({ ...current, waterRecords: { ...current.waterRecords, [todayKey]: [...(current.waterRecords[todayKey] ?? []), entry] } }));
    setNotice(t('waterSaved'));
  }

  function undoWater() {
    setData((current) => {
      const entries = [...(current.waterRecords[todayKey] ?? [])];
      entries.pop();
      return { ...current, waterRecords: { ...current.waterRecords, [todayKey]: entries } };
    });
  }

  function toggleReminderType(type: 'movement' | 'water') {
    setData((current) => {
      const types = current.reminderSettings.types.includes(type) ? current.reminderSettings.types.filter((item) => item !== type) : [...current.reminderSettings.types, type];
      return { ...current, reminderSettings: { ...current.reminderSettings, types } };
    });
  }

  async function requestReminderPermission() {
    if (!('Notification' in window)) { setNotice(t('remindersUnavailable')); return; }
    try {
      const result = await Notification.requestPermission();
      setNotice(result === 'granted' ? t('reminderNotImplemented') : t('reminderSaved'));
    } catch {
      setNotice(t('remindersUnavailable'));
    }
  }

  async function continueReminderStep() {
    if (data.reminderSettings.types.length > 0) await requestReminderPermission();
    setData((current) => ({ ...current, onboardingStep: 4, reminderSettings: { ...current.reminderSettings, enabled: false } }));
  }

  function setPlannerDate(date: Date) {
    setCalendarCursor(date);
    setSelectedDate(localDateKey(date));
  }

  function moveCalendar(direction: -1 | 1) {
    if (calendarMode === 'week') {
      const date = dateFromKey(selectedDate);
      date.setDate(date.getDate() + 7 * direction);
      setPlannerDate(date);
    } else {
      const cursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() + direction, 1);
      setCalendarCursor(cursor);
      setSelectedDate(localDateKey(cursor));
    }
  }

  function goToday() { setPlannerDate(new Date()); }

  function Brand({ compact = false }: { compact?: boolean }) {
    return <div className={`brand-lockup${compact ? ' compact' : ''}`}><img src={logoUrl} alt="" /><span>{t('appName')}</span></div>;
  }

  function Header({ title, back, detail = false }: { title?: string; back?: () => void; detail?: boolean }) {
    return <header className="app-header">
      <div className="header-leading">
        {back ? <button className="back-button" type="button" onClick={back} aria-label={t('back')}><Icon name="back" /></button> : Brand({ compact: true })}
        {title && <span className={`header-title${detail ? ' detail-title' : ''}`}>{title}</span>}
      </div>
      {screen === 'app' && tab !== 'profile' && <button className="header-profile-button" type="button" aria-label={t('navProfile')} onClick={() => { setTab('profile'); setSelectedWorkoutId(null); }}><Icon name="profile" size={21}/></button>}
    </header>;
  }

  function WelcomeScreen() {
    return <div className="welcome-screen">
      {Header({})}
      <section className="welcome-content" aria-labelledby="welcome-title">
        <div className="welcome-identity"><img className="welcome-logo" src={logoUrl} alt="Fit & Flow" /><h1>Fit &amp; Flow</h1><p className="welcome-tagline">{t('tagline')}</p></div>
        <article className="welcome-card">
          <p className="eyebrow"><span className="eyebrow-dot" />{t('welcomeEyebrow')}</p>
          <h2 id="welcome-title">{t('welcomeTitle')}</h2>
          <p className="welcome-copy">{t('welcomeCopy')}</p>
          <button className="primary-button" type="button" onClick={() => beginOnboarding()}>{t('getStarted')}<Icon name={language === 'ar' ? 'back' : 'next'} size={19}/></button>
          <div className="welcome-account-actions">{publicRegistrationEnabled && <><button type="button" onClick={() => setAuthMode('signup')}>{language === 'ar' ? 'سوّ حساب' : 'Create an account'}</button><span aria-hidden="true">·</span></>}<button type="button" onClick={() => setAuthMode('login')}>{language === 'ar' ? 'دخول' : 'Sign in'}</button></div>
          <p className="install-hint">{t('installHint')}</p>
        </article>
      </section>
      <footer className="welcome-footer"><span>{t('footer')}</span><span className="developer-credit" dir="ltr">deveᥣ᥆ρed ᑲy deeᥒᥲ h.</span></footer>
    </div>;
  }

  function OnboardingScreen() {
    const step = data.onboardingStep;
    const titles = [t('onboardingTitle'), t('preferencesTitle'), t('reminders')];
    const goalIcons: Record<GoalId, IconName> = { strength: 'strength', flexibility: 'flexibility', energy: 'energy', wellness: 'wellness' };
    const activityIcons: Record<ActivityId, IconName> = { pilates: 'pilates', yoga: 'yoga', walking: 'walking', strength: 'strength', mobility: 'mobility', dance: 'dance', relaxation: 'relaxation' };
    return <div className="onboarding-screen">
      {Header({ title: t('stepOf', { current: step, total: 4 }), back: goBackOnboarding })}
      <div className="onboarding-progress" aria-label={t('stepOf', { current: step, total: 4 })}><span style={{ width: `${(step / 4) * 100}%` }} /></div>
      <main className="onboarding-main">
        <div className="onboarding-heading"><p className="eyebrow">{t('stepOf', { current: step, total: 4 })}</p><h1>{titles[step - 1]}</h1>{step === 1 && <p>{t('onboardingIntro')}</p>}</div>

        {step === 1 && <label className="name-field"><span>{t('nameLabel')}</span><small>{t('nameHint')}</small><input maxLength={40} value={data.preferredName} onChange={(event) => setData((current) => ({ ...current, preferredName: event.target.value }))} autoComplete="given-name" /></label>}

        {step === 1 && <>
          <fieldset className="preference-group goals-group">
            <legend>{t('goalsQuestion')}</legend><p className="field-hint">{t('goalsHint')}</p>
            <div className="choice-grid">
              {goalIds.map((goal) => <button className={`choice-card goal-choice${draft.goals.includes(goal) ? ' selected' : ''}`} key={goal} type="button" aria-pressed={draft.goals.includes(goal)} onClick={() => toggleGoal(goal)}>
                <span className="choice-icon" style={{ backgroundColor: goalColors[goal] }}><Icon name={goalIcons[goal]} size={22}/></span><span className="choice-label">{t(goal)}</span><span className="choice-check"><Icon name="check" size={15}/></span>
              </button>)}
            </div>
          </fieldset>
        </>}

        {step === 2 && <>
          <fieldset className="preference-group">
            <legend>{t('experienceQuestion')}</legend>
            <div className="choice-grid">
              {experienceIds.map((experience) => <button key={experience} className={`choice-card row-choice${draft.experience === experience ? ' selected' : ''}`} type="button" aria-pressed={draft.experience === experience} onClick={() => updateDraft((current) => ({ ...current, experience }))}>
                <span className="choice-label">{t(experience)}</span><span className="choice-check"><Icon name="check" size={15}/></span>
              </button>)}
            </div>
          </fieldset>
          <fieldset className="preference-group">
            <legend>{t('activitiesQuestion')}</legend>
            <div className="choice-grid activity-grid">
              {activityIds.map((activity) => <button key={activity} className={`choice-card activity-choice${draft.activities.includes(activity) ? ' selected' : ''}`} type="button" aria-pressed={draft.activities.includes(activity)} onClick={() => toggleActivity(activity)}>
                <span className="choice-icon activity-icon"><Icon name={activityIcons[activity]} size={20}/></span><span className="choice-label">{copy.activityLabels[activity]}</span><span className="choice-check"><Icon name="check" size={15}/></span>
              </button>)}
            </div>
          </fieldset>
          <fieldset className="preference-group days-group">
            <legend>{t('daysQuestion')}</legend>
            <div className="days-stepper"><button type="button" aria-label={t('decreaseDays')} disabled={draft.daysPerWeek <= 1} onClick={() => updateDraft((current) => ({ ...current, daysPerWeek: Math.max(1, current.daysPerWeek - 1) }))}><Icon name="minus"/></button><strong>{t('days', { count: draft.daysPerWeek })}</strong><button type="button" aria-label={t('increaseDays')} disabled={draft.daysPerWeek >= 7} onClick={() => updateDraft((current) => ({ ...current, daysPerWeek: Math.min(7, current.daysPerWeek + 1) }))}><Icon name="plus"/></button></div>
          </fieldset>
        </>}

        {step === 3 && <section className="reminder-setup"><p>{t('remindersIntro')}</p><label className="reminder-choice"><input type="checkbox" checked={data.reminderSettings.types.includes('movement')} onChange={() => toggleReminderType('movement')} />{t('reminderMovement')}</label><label className="reminder-choice"><input type="checkbox" checked={data.reminderSettings.types.includes('water')} onChange={() => toggleReminderType('water')} />{t('reminderWater')}</label><label className="reminder-time">{t('reminderTime')}<input type="time" value={data.reminderSettings.time} onChange={(event) => setData((current) => ({ ...current, reminderSettings: { ...current.reminderSettings, time: event.target.value } }))} /></label><p className="reminder-disclaimer">{t('reminderNotImplemented')}</p></section>}

        {step === 4 && <div className="summary-card">
          <p>{t('readyCopy')}</p>
          {SummaryRow({ title: t('yourFocus'), values: draft.goals.map((goal) => t(goal)) })}
          {SummaryRow({ title: t('yourMovement'), values: draft.activities.map((activity) => copy.activityLabels[activity]) })}
          {SummaryRow({ title: t('yourExperience'), values: [t(draft.experience), t('days', { count: draft.daysPerWeek })] })}
        </div>}
      </main>
      <div className="onboarding-actions">
        {step > 1 && <button className="secondary-button" type="button" onClick={goBackOnboarding}><Icon name="back" size={18}/>{t('back')}</button>}
        {step === 3 && <button className="secondary-button" type="button" onClick={finishOnboarding}>{t('skipReminders')}</button>}
        {step < 4 ? <button className="primary-button" type="button" disabled={step === 1 ? draft.goals.length === 0 : step === 2 && draft.activities.length === 0} onClick={() => step === 3 ? void continueReminderStep() : setData((current) => ({ ...current, onboardingStep: current.onboardingStep + 1 }))}>{step === 3 ? t('enableReminders') : t('next')}<Icon name={language === 'ar' ? 'back' : 'next'} size={19}/></button> : <button className="primary-button" type="button" onClick={finishOnboarding}>{t('startJourney')}<Icon name={language === 'ar' ? 'back' : 'next'} size={19}/></button>}
      </div>
    </div>;
  }

  function SummaryRow({ title, values }: { title: string; values: string[] }) {
    return <div className="summary-row"><span>{title}</span><div>{values.map((value) => <span className="summary-chip" key={value}>{value}</span>)}</div></div>;
  }

  function WorkoutCard({ id, compact = false }: { id: WorkoutId; compact?: boolean }) {
    const workout = findWorkout(id);
    if (!workout) return null;
    if (compact) return <button className="workout-card compact-workout" type="button" onClick={() => openWorkout(id)}>
      <span className="workout-art" style={{ backgroundColor: goalColors[workout.goal] }}><Icon name={workout.activity} size={22}/></span>
      <span className="workout-card-copy"><strong>{workoutTitle(id)}</strong><span>{copy.workoutCategories[workout.category]} <span aria-hidden="true">·</span> {t('minutes', { count: workout.minutes })}</span></span>
      <Icon name={language === 'ar' ? 'back' : 'next'} size={18}/>
    </button>;
    return <article className={`workout-tile artwork-${workout.category}`}>
      <button className="workout-tile-open" type="button" onClick={() => openWorkout(id)} aria-label={`${workoutTitle(id)} — ${t('openWorkout')}`}>
        <span className="workout-thumbnail"><span className="thumbnail-orbit"/><span className="thumbnail-bloom"/><span className="thumbnail-figure"><Icon name={workout.activity} size={43}/></span><span className="thumbnail-duration"><Icon name="clock" size={14}/>{t('minutes', { count: workout.minutes })}</span></span>
        <span className="workout-tile-copy"><span className="workout-category-label">{copy.workoutCategories[workout.category]}</span><strong>{workoutTitle(id)}</strong><span className="workout-tile-meta">{workout.level === 'beginner' ? t('levelBeginner') : workout.level === 'intermediate' ? t('levelIntermediate') : t('allLevels')}<span aria-hidden="true"> · </span>{workout.equipment.map((item) => copy[item === 'none' ? 'equipmentNone' : item === 'mat' ? 'equipmentMat' : item === 'chair' ? 'equipmentChair' : 'equipmentLightWeights']).join(', ')}</span></span>
      </button>
      <button className={`favorite-button${data.favoriteWorkoutIds.includes(id) ? ' is-favorite' : ''}`} type="button" aria-pressed={data.favoriteWorkoutIds.includes(id)} aria-label={data.favoriteWorkoutIds.includes(id) ? t('unfavorite') : t('favorite')} onClick={() => toggleFavorite(id)}>{data.favoriteWorkoutIds.includes(id) ? '♥' : '♡'}</button>
    </article>;
  }

  function HomeScreen() {
    const recommended = workouts.find((workout) => data.preferences.goals.includes(workout.goal)) ?? workouts[0];
    const nextPlanned = [...data.plannedSessions].sort((a, b) => a.date.localeCompare(b.date)).find((item) => item.date >= todayKey);
    const waterTotal = Math.round((data.waterRecords[todayKey] ?? []).reduce((sum, item) => sum + (item.unit === data.waterUnit ? item.amount : data.waterUnit === 'ml' ? item.amount * 240 : item.amount / 240), 0) * 10) / 10;
    return <div className="page-content home-page">
      <section className="home-intro"><p className="eyebrow">{personalizedGreeting}</p><h1>{t('homeTitle')}</h1><p>{t('homeCopy')}</p></section>
      <section className="stats-strip" aria-label={t('thisWeek')}>
        {StatCard({ label: t('thisWeek'), value: String(thisWeekCompletions.length), suffix: t('sessions'), tint: 'lilac' })}
        {StatCard({ label: t('activeDays'), value: String(activeDaysThisWeek), suffix: `/ ${data.preferences.daysPerWeek}`, tint: 'mint' })}
      </section>
      <section className="home-section">
        <div className="section-heading"><h2>{t('focusForYou')}</h2><button className="text-button" type="button" onClick={() => beginOnboarding('home')}>{t('editPreferences')}</button></div>
        <div className="focus-chips">{data.preferences.goals.map((goal) => <span className="focus-chip" key={goal}><span style={{ backgroundColor: goalColors[goal] }} />{t(goal)}</span>)}</div>
      </section>
        <section className="recommendation-card">
        <div className="section-heading"><div><p className="eyebrow">{t('suggested')}</p><h2>{workoutTitle(recommended.id)}</h2></div><span className="recommendation-mark"><Icon name={recommended.activity} size={26}/></span></div>
        <p>{workoutDescription(recommended.id)}</p>
        <button className="secondary-button" type="button" onClick={() => openWorkout(recommended.id)}>{t('openWorkout')}<Icon name={language === 'ar' ? 'back' : 'next'} size={18}/></button>
      </section>
      <section className="home-section wellness-section"><div className="section-heading"><div><p className="eyebrow">{t('waterToday')}</p><h2>{t('wellness')}</h2></div></div>
        <div className="wellness-grid">
          <article className="wellness-card tint-lilac"><span className="wellness-icon"><Icon name="steps"/></span><strong>{t('steps')}</strong><b>{new Intl.NumberFormat(language === 'ar' ? 'ar-SA' : 'en-US').format(data.stepRecords[todayKey] ?? 0)}</b><label><input aria-label={t('stepsPlaceholder')} inputMode="numeric" type="number" min="0" value={stepInput} placeholder={t('stepsPlaceholder')} onChange={(event) => setStepInput(event.target.value)} /><button type="button" onClick={saveSteps}>{t('saveSteps')}</button></label></article>
          <article className="wellness-card tint-mint"><span className="wellness-icon"><Icon name="water"/></span><strong>{t('water')}</strong><b>{waterTotal} {data.waterUnit === 'ml' ? 'ml' : waterTotal === 1 ? t('waterUnitCupOne') : t('waterUnitCup')}</b><label><select aria-label={t('water')} value={data.waterUnit} onChange={(event) => { const unit = event.target.value as 'ml' | 'cup'; setData((current) => ({ ...current, waterUnit: unit })); setWaterInput(unit === 'cup' ? '1' : '250'); }}><option value="ml">{t('waterUnitMl')}</option><option value="cup">{t('waterUnitCup')}</option></select><input aria-label={t('waterPlaceholder')} type="number" min="1" value={waterInput} onChange={(event) => setWaterInput(event.target.value)} /><button type="button" onClick={addWater}>{t('addWater')}</button>{(data.waterRecords[todayKey] ?? []).length > 0 && <button className="undo-button" type="button" onClick={undoWater}>{t('undoWater')}</button>}</label></article>
          <article className="wellness-card tint-blush"><span className="wellness-icon"><Icon name="mood"/></span><strong>{t('mood')}</strong><p>🙂</p><small>{t('comingSoon')}</small></article>
          <article className="wellness-card tint-blue"><span className="wellness-icon"><Icon name="sleep"/></span><strong>{t('sleep')}</strong><p>🌙</p><small>{t('comingSoon')}</small></article>
        </div>
      </section>
      <section className="garden-card"><span><Icon name="garden" size={26}/></span><div><h2>{t('gardenTitle')}</h2><p>{t('gardenCopy')}</p></div></section>
      <section className="nutrition-card"><span className="nutrition-icon"><Icon name="nutrition" size={24}/></span><div><p className="eyebrow">{t('comingSoon')}</p><h2>{t('nutritionTitle')}</h2><p>{t('nutritionCopy')}</p></div><span className="nutrition-sparkle" aria-hidden="true">✦</span></section>
      <section className="home-section">
        <div className="section-heading"><h2>{t('upcoming')}</h2><button className="text-button" type="button" onClick={() => setTab('planner')}>{t('openPlanner')}</button></div>
        {nextPlanned ? <div className="upcoming-card"><span className="upcoming-date"><Icon name="calendar" size={18}/>{dateLabel(nextPlanned.date, language)}</span>{WorkoutCard({ id: nextPlanned.workoutId, compact: true })}</div> : <div className="empty-inline"><span><Icon name="planner" size={20}/></span><p>{t('noUpcoming')}</p></div>}
      </section>
      <div className="quick-links"><button type="button" onClick={() => setTab('explore')}><Icon name="explore"/>{t('browseWorkouts')}</button><button type="button" onClick={() => setTab('progress')}><Icon name="progress"/>{t('viewProgress')}</button></div>
    </div>;
  }

  function StatCard({ label, value, suffix, tint }: { label: string; value: string; suffix?: string; tint: string }) {
    return <div className={`stat-card tint-${tint}`}><span>{label}</span><strong>{value}<small>{suffix}</small></strong></div>;
  }

  function ExploreScreen() {
    const normalized = search.trim().toLocaleLowerCase(language === 'ar' ? 'ar' : 'en');
    const visibleWorkouts = allWorkouts.filter((workout) => {
      if (filter !== 'all' && workout.category !== filter) return false;
      if (durationFilter === 'short' && workout.minutes > 15) return false;
      if (durationFilter === 'medium' && (workout.minutes < 16 || workout.minutes > 30)) return false;
      if (durationFilter === 'long' && workout.minutes <= 30) return false;
      if (experienceFilter === 'beginner' && !['beginner', 'all'].includes(workout.level)) return false;
      if (experienceFilter === 'intermediate' && !['intermediate', 'all'].includes(workout.level)) return false;
      if (equipmentFilter !== 'all' && !workout.equipment.includes(equipmentFilter)) return false;
      if (contentLanguageFilter !== 'all' && !workout.languages.includes(contentLanguageFilter)) return false;
      if (favoritesOnly && !data.favoriteWorkoutIds.includes(workout.id)) return false;
      if (!normalized) return true;
      const title = workoutTitle(workout.id).toLocaleLowerCase(language === 'ar' ? 'ar' : 'en');
      const description = workoutDescription(workout.id).toLocaleLowerCase(language === 'ar' ? 'ar' : 'en');
      return title.includes(normalized) || description.includes(normalized) || copy.workoutCategories[workout.category].toLocaleLowerCase().includes(normalized);
    });
    return <div className="page-content explore-page">
      <section className="page-intro explore-intro"><div><p className="eyebrow">{t('workoutLibrary')}</p><h1>{t('exploreTitle')}</h1><p>{t('exploreCopy')}</p></div><span className="explore-hero-art"><span/><span/><span/></span></section>
      <div className="explore-actions"><button className={`secondary-button${favoritesOnly ? ' selected-filter' : ''}`} type="button" aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly((value) => !value)}>♥ {t('favorites')} ({data.favoriteWorkoutIds.length})</button><button className="primary-button builder-trigger" type="button" onClick={() => setBuilderOpen((value) => !value)}><Icon name="plus" size={18}/>{t('customBuilder')}</button></div>
      {builderOpen && <form className="builder-card" onSubmit={(event) => { event.preventDefault(); saveCustomWorkout(); }}>
        <div className="section-heading"><h2>{t('customBuilder')}</h2><button className="icon-button" type="button" aria-label={t('back')} onClick={() => setBuilderOpen(false)}><Icon name="close" size={17}/></button></div>
        <label>{t('builderTitle')} · English<input required maxLength={60} value={customTitleEn} onChange={(event) => setCustomTitleEn(event.target.value)} /></label>
        <label>{t('builderTitle')} · العربية<input required maxLength={60} dir="rtl" value={customTitleAr} onChange={(event) => setCustomTitleAr(event.target.value)} /></label>
        <label>{t('builderDescription')} · English<textarea maxLength={240} value={customDescriptionEn} onChange={(event) => setCustomDescriptionEn(event.target.value)} /></label>
        <label>{t('builderDescription')} · العربية<textarea maxLength={240} dir="rtl" value={customDescriptionAr} onChange={(event) => setCustomDescriptionAr(event.target.value)} /></label>
        <div className="builder-fields"><label>{t('builderCategory')}<select value={customCategory} onChange={(event) => setCustomCategory(event.target.value as WorkoutCategory)}>{workoutCategories.map((category) => <option key={category} value={category}>{copy.workoutCategories[category]}</option>)}</select></label><label>{t('builderMinutes')}<input type="number" min="5" max="60" value={customMinutes} onChange={(event) => setCustomMinutes(event.target.value)} /></label><label>{t('builderLevel')}<select value={customLevel} onChange={(event) => setCustomLevel(event.target.value as 'beginner' | 'intermediate' | 'all')}><option value="beginner">{t('levelBeginner')}</option><option value="intermediate">{t('levelIntermediate')}</option><option value="all">{t('allLevels')}</option></select></label></div>
        <fieldset className="builder-equipment"><legend>{t('builderEquipment')}</legend>{equipmentIds.map((id) => <label key={id}><input type="checkbox" checked={customEquipment.includes(id)} onChange={() => toggleCustomEquipment(id)} />{t(id === 'none' ? 'equipmentNone' : id === 'mat' ? 'equipmentMat' : id === 'chair' ? 'equipmentChair' : 'equipmentLightWeights')}</label>)}</fieldset>
        <p className="builder-safety">{t('safeMovement')}</p><button className="primary-button" type="submit" disabled={!customTitleEn.trim() || !customTitleAr.trim()}>{t('saveCustom')}</button>
      </form>}
      <label className="search-field"><Icon name="explore" size={19}/><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('searchWorkouts')} aria-label={t('searchWorkouts')}/>{search && <button type="button" onClick={() => setSearch('')} aria-label={t('clearSearch')}><Icon name="close" size={17}/></button>}</label>
      <div className="filter-row category-filters" role="group" aria-label={t('categoriesTitle')}>
        {(['all', ...workoutCategories] as const).map((item) => <button key={item} type="button" className={filter === item ? 'active' : ''} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item === 'all' ? t('all') : copy.workoutCategories[item]}</button>)}
      </div>
      <div className="workout-filter-grid">
        <label>{t('durationFilter')}<select value={durationFilter} onChange={(event) => setDurationFilter(event.target.value as typeof durationFilter)}><option value="all">{t('durationAny')}</option><option value="short">{t('durationShort')}</option><option value="medium">{t('durationMedium')}</option><option value="long">{t('durationLong')}</option></select></label>
        <label>{t('experienceFilter')}<select value={experienceFilter} onChange={(event) => setExperienceFilter(event.target.value as typeof experienceFilter)}><option value="all">{t('experienceAny')}</option><option value="beginner">{t('levelBeginner')}</option><option value="intermediate">{t('levelIntermediate')}</option></select></label>
        <label>{t('equipmentFilter')}<select value={equipmentFilter} onChange={(event) => setEquipmentFilter(event.target.value as EquipmentId | 'all')}><option value="all">{t('equipmentAny')}</option>{equipmentIds.map((id) => <option key={id} value={id}>{t(id === 'none' ? 'equipmentNone' : id === 'mat' ? 'equipmentMat' : id === 'chair' ? 'equipmentChair' : 'equipmentLightWeights')}</option>)}</select></label>
        <label>{t('contentLanguage')}<select value={contentLanguageFilter} onChange={(event) => setContentLanguageFilter(event.target.value as 'all' | Language)}><option value="all">{t('languageAll')}</option><option value="en">English</option><option value="ar">العربية</option></select></label>
      </div>
      <div className="workout-grid">{visibleWorkouts.map((workout) => <div key={workout.id}>{WorkoutCard({ id: workout.id })}</div>)}</div>
      {visibleWorkouts.length === 0 && <div className="empty-state"><span><Icon name="explore" size={25}/></span><p>{t('noResults')}</p></div>}
    </div>;
  }

  function WorkoutDetail({ id }: { id: WorkoutId }) {
    const workout = findWorkout(id);
    if (!workout) return null;
    const planned = data.plannedSessions.some((item) => item.date === selectedDate && item.workoutId === id);
    const completedToday = data.completedSessions.some((item) => item.workoutId === id && item.date === todayKey);
    const video = 'video' in workout ? workout.video : undefined;
    const instructor = 'instructor' in workout ? workout.instructor[language] : t('customInstructor');
    const currentInterval = timerPlan[timerIndex];
    const canUseVoice = 'speechSynthesis' in window;
    const canUseSound = typeof window.AudioContext !== 'undefined' || typeof (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext !== 'undefined';
    const mm = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
    const ss = String(timerSeconds % 60).padStart(2, '0');
    return <div className="page-content detail-page">
      <div className={`detail-art artwork-${workout.category}`}><span className="detail-art-orbit"/><Icon name={workout.activity} size={61}/><span className="detail-art-bloom"/></div>
      <p className="eyebrow">{t('workoutDetail')}</p><h1>{workoutTitle(id)}</h1>
      <div className="detail-meta"><span><Icon name="clock" size={17}/>{t('minutes', { count: workout.minutes })}</span><span>{workout.level === 'beginner' ? t('levelBeginner') : workout.level === 'intermediate' ? t('levelIntermediate') : t('allLevels')}</span></div>
      <p className="detail-description">{workoutDescription(id)}</p>
      <div className="detail-focus"><span className="focus-chip"><span style={{ backgroundColor: goalColors[workout.goal] }}/>{copy.workoutCategories[workout.category]}</span><span className="focus-chip"><span style={{ backgroundColor: 'var(--lilac)' }}/>{workout.equipment.map((item) => copy[item === 'none' ? 'equipmentNone' : item === 'mat' ? 'equipmentMat' : item === 'chair' ? 'equipmentChair' : 'equipmentLightWeights']).join(', ')}</span></div>
      <section className="instructor-card"><span className="instructor-avatar"><Icon name={workout.activity} size={23}/></span><div><small>{t('instructor')}</small>{'instructorUrl' in workout && workout.instructorUrl ? <a href={workout.instructorUrl} target="_blank" rel="noreferrer">{instructor}</a> : <strong>{instructor}</strong>}</div></section>
      {'instructions' in workout && <section className="movement-guide"><h2>{t('movementGuide')}</h2><ol>{workout.instructions[language].map((instruction, index) => <li key={index}>{instruction}</li>)}</ol></section>}
      {video && <section className="video-section"><div className="video-heading"><div><p className="eyebrow">{t('workoutVideo')}</p><h2>{video.title}</h2></div><span className="video-badge">YouTube</span></div><div className="video-frame"><iframe src={`https://www.youtube.com/embed/${video.id}?rel=0`} title={video.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div><div className="video-attribution"><p>{t('youtubeCredit', { creator: video.creator })} · English</p><a className="video-original" href={video.originalUrl} target="_blank" rel="noopener noreferrer">{t('openOriginalVideo')}<span aria-hidden="true">↗</span></a></div><p className="video-note">{t('videoEmbedNote')}</p></section>}
      <div className="detail-note"><Icon name="wellness" size={18}/><p>{t('workoutNote')}</p></div>
      <section className="timer-card"><div className="section-heading"><div><p className="eyebrow">{t('duration')}</p><h2>{t('intervalCount', { current: Math.min(timerIndex + 1, timerPlan.length), total: timerPlan.length })}</h2></div><strong className="timer-readout" aria-live="polite">{mm}:{ss}</strong></div><p className="timer-current">{currentInterval ? t(currentInterval.name as TranslationKey) : t('startTimer')}</p><p className="timer-guidance">{currentInterval ? safeMovementNotes[currentInterval.name as keyof typeof safeMovementNotes]?.[language] ?? t('safeMovement') : t('safeMovement')}</p><div className="timer-controls"><button className="primary-button" type="button" onClick={() => { if (timerSeconds === 0) { setTimerIndex(0); setTimerSeconds(timerPlan[0]?.seconds ?? 0); } setTimerRunning((running) => !running); }}>{timerRunning ? t('pauseTimer') : timerSeconds > 0 ? t('resumeTimer') : t('startTimer')}</button><button className="secondary-button" type="button" onClick={advanceTimer}>{t('skipInterval')}</button><button className="secondary-button" type="button" onClick={goToRest}>{t('takeRest')}</button></div><div className="timer-options"><button type="button" disabled={!canUseVoice} aria-pressed={voiceEnabled} onClick={() => { if (!canUseVoice) return; setVoiceEnabled((enabled) => !enabled); if (!voiceEnabled && currentInterval) speakInterval(currentInterval.name); if (voiceEnabled) window.speechSynthesis.cancel(); }}>{t('voiceGuidance')}{!canUseVoice ? ` · ${t('voiceUnsupported')}` : ''}</button><button type="button" disabled={!canUseSound} aria-pressed={soundEnabled} onClick={toggleSound}>{t('soundCues')}</button></div></section>
      <p className="offline-note">{t('offlineInstructions')}</p>
      <div className="detail-actions">
        <button className="primary-button" type="button" disabled={planned} onClick={() => addWorkoutToPlan(id)}>{planned ? t('addedToPlan') : t('addToPlan')}<Icon name={planned ? 'check' : 'planner'} size={18}/></button>
        <button className="secondary-button full-width" type="button" disabled={completedToday} onClick={() => logWorkout(id)}>{completedToday ? t('loggedComplete') : t('logComplete')}<Icon name="check" size={18}/></button>
      </div>
    </div>;
  }

  function PlannerScreen() {
    const selectedDateObj = dateFromKey(selectedDate);
    const locale = language === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US';
    const selectedItems = data.plannedSessions.filter((item) => item.date === selectedDate).sort((a, b) => a.id.localeCompare(b.id));
    const monday = mondayOf(calendarMode === 'week' ? selectedDateObj : calendarCursor);
    const weekDates = Array.from({ length: 7 }, (_, index) => { const date = new Date(monday); date.setDate(date.getDate() + index); return date; });
    const monthFirst = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth(), 1);
    const monthOffset = (monthFirst.getDay() + 6) % 7;
    const monthDayCount = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() + 1, 0).getDate();
    const monthDates = Array.from({ length: Math.ceil((monthOffset + monthDayCount) / 7) * 7 }, (_, index) => index - monthOffset + 1);
    const periodLabel = calendarMode === 'week'
      ? `${dateLabel(localDateKey(weekDates[0]), language, { month: 'short', day: 'numeric' })} – ${dateLabel(localDateKey(weekDates[6]), language, { month: 'short', day: 'numeric' })}`
      : new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(calendarCursor);
    const dayHeads = copy.dayShort;
    function DateButton({ date, inMonth = true }: { date: Date; inMonth?: boolean }) {
      const key = localDateKey(date);
      const hasPlan = data.plannedSessions.some((item) => item.date === key);
      const selected = key === selectedDate;
      return <button className={`calendar-day${selected ? ' selected' : ''}${key === todayKey ? ' today' : ''}${!inMonth ? ' out-month' : ''}${hasPlan ? ' has-plan' : ''}`} type="button" aria-label={dateLabel(key, language)} aria-pressed={selected} onClick={() => { setPlannerDate(date); if (calendarMode === 'month') setCalendarCursor(new Date(date.getFullYear(), date.getMonth(), 1)); }}><span>{new Intl.NumberFormat(locale, { useGrouping: false }).format(date.getDate())}</span>{hasPlan && <i aria-hidden="true"/>}</button>;
    }
    return <div className="page-content planner-page">
      <section className="page-intro"><p className="eyebrow">{t('navPlanner')}</p><h1>{t('plannerTitle')}</h1><p>{t('plannerCopy')}</p></section>
      <div className="planner-toolbar">
        <div className="segmented-control" role="group" aria-label={t('navPlanner')}><button className={calendarMode === 'week' ? 'active' : ''} aria-pressed={calendarMode === 'week'} type="button" onClick={() => setCalendarMode('week')}>{t('week')}</button><button className={calendarMode === 'month' ? 'active' : ''} aria-pressed={calendarMode === 'month'} type="button" onClick={() => setCalendarMode('month')}>{t('month')}</button></div>
        <button className="today-button" type="button" onClick={goToday}>{t('today')}</button>
      </div>
      <section className="calendar-card" aria-label={periodLabel}>
        <div className="calendar-heading"><button type="button" aria-label={t('previous')} onClick={() => moveCalendar(-1)}><Icon name="back"/></button><strong>{periodLabel}</strong><button type="button" aria-label={t('nextPeriod')} onClick={() => moveCalendar(1)}><Icon name="next"/></button></div>
        <div className="calendar-grid" role="grid">
          {dayHeads.map((day, index) => <span className="calendar-weekday" key={`${day}-${index}`}>{day}</span>)}
          {calendarMode === 'week' ? weekDates.map((date) => <div key={localDateKey(date)}>{DateButton({ date })}</div>) : monthDates.map((day, index) => {
            const inMonth = day > 0 && day <= monthDayCount;
            const date = inMonth ? new Date(calendarCursor.getFullYear(), calendarCursor.getMonth(), day) : new Date(calendarCursor.getFullYear(), calendarCursor.getMonth(), day);
            return <div key={`${index}-${day}`}>{DateButton({ date, inMonth })}</div>;
          })}
        </div>
      </section>
      <section className="selected-day-section">
        <div className="section-heading"><div><p className="eyebrow">{t('scheduledFor', { date: dateLabel(selectedDate, language) })}</p><h2>{dateLabel(selectedDate, language, { weekday: 'long', day: 'numeric', month: 'long' })}</h2></div><span className="day-count">{selectedItems.length}</span></div>
        {selectedItems.length ? <div className="planned-list">{selectedItems.map((item) => <div className="planned-item" key={item.id}>{WorkoutCard({ id: item.workoutId, compact: true })}<button className="icon-button remove-button" type="button" aria-label={t('removePlan')} onClick={() => removePlanned(item.id)}><Icon name="close" size={18}/></button></div>)}</div> : <div className="empty-inline"><span><Icon name="calendar" size={20}/></span><p>{t('noSessionsDay')}</p></div>}
        <button className="secondary-button add-session-button" type="button" onClick={() => { setSelectedWorkoutId(null); setTab('explore'); }}><Icon name="plus" size={18}/>{t('planSession')}</button>
      </section>
    </div>;
  }

  function ProgressScreen() {
    const monday = mondayOf(new Date());
    const chart = Array.from({ length: 7 }, (_, index) => { const date = new Date(monday); date.setDate(date.getDate() + index); const key = localDateKey(date); return { key, count: data.completedSessions.filter((item) => item.date === key).length, label: copy.dayShort[index] }; });
    const max = Math.max(1, ...chart.map((day) => day.count));
    const activeDays = new Set(data.completedSessions.map((item) => item.date)).size;
    return <div className="page-content progress-page">
      <section className="page-intro"><p className="eyebrow">{t('navProgress')}</p><h1>{t('progressTitle')}</h1><p>{t('progressCopy')}</p></section>
      <section className="progress-summary">
        <div className="progress-total"><strong>{data.completedSessions.length}</strong><span>{t('totalSessions')}</span><span className="progress-sparkle"><Icon name="wellness" size={29}/></span></div>
        <div className="progress-stats">{StatCard({ label: t('activeDays'), value: String(activeDays), tint: 'mint' })}{StatCard({ label: t('thisMonth'), value: String(thisMonthCompletions.length), suffix: t('sessions'), tint: 'blush' })}</div>
      </section>
      <section className="chart-card"><div className="section-heading"><h2>{t('thisWeek')}</h2><span>{thisWeekCompletions.length} {t('sessions')}</span></div><div className="week-chart" role="img" aria-label={`${t('thisWeek')}: ${thisWeekCompletions.length} ${t('sessions')}`}>
        {chart.map((day) => <div className="chart-column" key={day.key}><div className="chart-track"><span style={{ height: `${day.count ? Math.max(12, (day.count / max) * 100) : 0}%` }}/></div><span className="chart-day">{day.label}</span></div>)}
      </div></section>
      <section className="home-section recent-section"><div className="section-heading"><h2>{t('recentSessions')}</h2></div>
        {data.completedSessions.length ? <div className="recent-list">{data.completedSessions.slice(0, 8).map((item) => <div className="recent-item" key={item.id}><span className="recent-icon"><Icon name="check" size={18}/></span><span><strong>{workoutTitle(item.workoutId)}</strong><small>{dateLabel(item.date, language)}</small></span><span className="recent-duration">{t('minutes', { count: findWorkout(item.workoutId)?.minutes ?? 0 })}</span><button className="icon-button recent-remove" type="button" aria-label={`${t('removeSession')} — ${workoutTitle(item.workoutId)}`} onClick={() => removeCompleted(item.id)}><Icon name="close" size={15}/></button></div>)}</div> : <div className="empty-inline"><span><Icon name="progress" size={20}/></span><p>{t('noProgress')}</p></div>}
      </section>
    </div>;
  }

  function ProfileScreen() {
    return <div className="page-content profile-page">
      <section className="page-intro"><p className="eyebrow">{t('navProfile')}</p><h1>{t('profileTitle')}</h1><p>{t('profileCopy')}</p></section>
      <section className="profile-card profile-identity"><span className="profile-avatar"><img src={logoUrl} alt=""/></span><div><strong>{t('appName')}</strong><span>{t('savedLocally')}</span></div></section>
      <section className="profile-section account-profile-section">
        <div className="section-heading"><h2>{language === 'ar' ? 'حسابك' : 'Your account'}</h2><span className={`account-status ${authUser ? 'connected' : ''}`}>{!authReady ? (language === 'ar' ? 'لحظة...' : 'Checking…') : authUser ? (language === 'ar' ? 'متصل' : 'Connected') : (language === 'ar' ? 'ضيف' : 'Guest')}</span></div>
        {!authUser ? <><p>{language === 'ar' ? 'الحساب اختياري. بيانات نشاطك وصحتك تبقى محفوظة على جهازك.' : 'An account is optional. Your wellness and activity records stay on this device.'}</p><div className="account-profile-actions">{publicRegistrationEnabled && <button className="primary-button" type="button" disabled={!authReady} onClick={() => setAuthMode('signup')}>{language === 'ar' ? 'إنشاء حساب' : 'Create account'}</button>}<button className="secondary-button" type="button" disabled={!authReady} onClick={() => setAuthMode('login')}>{language === 'ar' ? 'تسجيل الدخول' : 'Sign in'}</button></div></> : <><p className="account-email">{authUser.email}</p><label className="account-name-field">{language === 'ar' ? 'الاسم اللي تحب نستخدمه' : 'Display name or nickname'}<input value={accountDisplayName} maxLength={40} onChange={(event) => setAccountDisplayName(event.target.value)} /></label><small className="account-name-sharing-note">{language === 'ar' ? 'الاسم اللي تحفظه هنا هو اللي يطلع في قائمة الإدارة.' : 'Only the account name you save here appears in the admin names list.'}</small>{data.preferredName.trim() && data.preferredName.trim() !== accountDisplayName.trim() && <button className="text-button use-local-name" type="button" disabled={accountBusy} onClick={() => setAccountDisplayName(data.preferredName.trim().slice(0, 40))}>{language === 'ar' ? 'استخدم الاسم المحفوظ على هالجهاز' : 'Use the name saved on this device'}</button>}<button className="secondary-button" type="button" disabled={accountBusy} onClick={saveAccountName}>{language === 'ar' ? 'احفظ اسم الحساب' : 'Save account name'}</button>{passwordResetEnabled && <button className="text-button account-action" type="button" disabled={accountBusy} onClick={() => { setAuthMode('forgot'); }}>{language === 'ar' ? 'غيّر كلمة المرور' : 'Reset password'}</button>}<button className="text-button account-action" type="button" disabled={accountBusy} onClick={() => void signOut()}>{language === 'ar' ? 'تسجيل الخروج' : 'Sign out'}</button><button className="text-button account-action danger-text" type="button" disabled={accountBusy || !accountDeletionReady} onClick={() => void deleteAccount()}>{language === 'ar' ? 'حذف الحساب' : 'Delete account'}</button>{!accountDeletionReady && <p className="account-delete-note">{language === 'ar' ? 'حذف الحساب بيتفعّل بعد اختبار إعداد الخادم الآمن.' : 'Account deletion will be enabled after the secure server function is tested.'}</p>}<button className="secondary-button admin-open-button" type="button" disabled={accountBusy} onClick={() => setAdminOpen(true)}>{language === 'ar' ? 'لوحة الإدارة' : 'Admin dashboard'}</button></>}
        <p className="account-privacy-inline">{language === 'ar' ? 'نحفظ بريدك للدخول والتأكيد واستعادة كلمة المرور، واسمك الاختياري ببروفايلك وبيانات الحساب. وتمرّ على Supabase بيانات تقنية عن الدخول والجلسة. سجلات الصحة والعافية والأكل والتمارين خاصة ومحفوظة محليًا على هالجهاز.' : 'We store your email for sign-in, verification and password recovery, plus your optional display name in your profile and Auth metadata. Supabase also processes technical sign-in and session data. Health, wellness, food and workout records remain private and stored locally on this device.'}</p>
      </section>
      <HelpImprove language={language} initialName={accountDisplayName || data.preferredName} />
      <section className="profile-section settings-section"><h2>{t('appearance')}</h2><div className="settings-row"><span>{t('language')}</span><div className="language-control" role="group" aria-label={t('language')}><button type="button" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button><button type="button" aria-pressed={language === 'ar'} onClick={() => setLanguage('ar')}>عربي</button></div></div><div className="settings-row"><span>{t('appearance')}</span><div className="mode-control" role="group" aria-label={t('appearance')}><button type="button" aria-pressed={data.theme === 'light'} onClick={() => setTheme('light')}><span className="sun-icon" aria-hidden="true">☼</span><span className="mode-label">{t('light')}</span></button><button type="button" aria-pressed={data.theme === 'dark'} onClick={() => setTheme('dark')}><span className="moon-icon" aria-hidden="true">◐</span><span className="mode-label">{t('dark')}</span></button></div></div></section>
      <section className="profile-section"><div className="section-heading"><h2>{t('yourFocus')}</h2><button className="text-button" type="button" onClick={() => beginOnboarding('profile')}>{t('editPreferences')}</button></div><div className="focus-chips">{data.preferences.goals.map((goal) => <span className="focus-chip" key={goal}><span style={{ backgroundColor: goalColors[goal] }}/>{t(goal)}</span>)}</div></section>
      <section className="profile-section"><label className="name-field profile-name-field"><span>{t('nameLabel')}</span><input maxLength={40} value={data.preferredName} onChange={(event) => setData((current) => ({ ...current, preferredName: event.target.value }))} /><button className="secondary-button" type="button" onClick={() => savePreferredName(data.preferredName)}>{t('saveName')}</button></label></section>
      <section className="profile-section"><h2>{t('yourMovement')}</h2><div className="profile-card preference-summary"><div><span className="summary-label">{t('activitiesQuestion')}</span><div className="focus-chips">{data.preferences.activities.map((activity) => <span className="focus-chip" key={activity}><span style={{ backgroundColor: 'var(--lilac)' }}/>{copy.activityLabels[activity]}</span>)}</div></div><div className="summary-row"><span>{t('yourExperience')}</span><strong>{copy.experienceLabels[data.preferences.experience]}</strong></div><div className="summary-row"><span>{t('daysQuestion')}</span><strong>{t('days', { count: data.preferences.daysPerWeek })}</strong></div></div></section>
      <section className="profile-section reminder-profile"><h2>{t('reminders')}</h2><p>{t('remindersIntro')}</p><label className="reminder-choice"><input type="checkbox" checked={data.reminderSettings.types.includes('movement')} onChange={() => toggleReminderType('movement')} />{t('reminderMovement')}</label><label className="reminder-choice"><input type="checkbox" checked={data.reminderSettings.types.includes('water')} onChange={() => toggleReminderType('water')} />{t('reminderWater')}</label><label className="reminder-time">{t('reminderTime')}<input type="time" value={data.reminderSettings.time} onChange={(event) => setData((current) => ({ ...current, reminderSettings: { ...current.reminderSettings, time: event.target.value } }))} /></label><button className="secondary-button" type="button" onClick={requestReminderPermission}>{t('reminderPermission')}</button><p className="reminder-disclaimer">{t('reminderNotImplemented')}</p></section>
      <section className="profile-section"><button className="secondary-button full-width" type="button" onClick={() => beginOnboarding('profile')}>{t('resetOnboarding')}<Icon name="next" size={18}/></button></section>
      <section className="profile-section version-card"><div><p className="eyebrow">{t('appVersion')}</p><h2>Fit &amp; Flow <span>v{APP_VERSION}</span></h2></div><p>{t('releaseNotes')}</p><ul><li>{t('releaseNoteVideos')}</li><li>{t('releaseNoteUpdates')}</li><li>{t('releaseNoteNutrition')}</li></ul></section>
      <section className="profile-section about-credit"><h2>{t('about')}</h2><p className="developer-credit" dir="ltr">deveᥣ᥆ρed ᑲy deeᥒᥲ h.</p></section>
    </div>;
  }

  function BottomNavigation() {
    return <nav className="bottom-nav" aria-label={t('navigation')}>
      {tabs.map((item) => <button key={item.id} className={`nav-item${tab === item.id && !selectedWorkoutId ? ' active' : ''}`} type="button" aria-current={tab === item.id && !selectedWorkoutId ? 'page' : undefined} onClick={() => { setTab(item.id); setSelectedWorkoutId(null); }}><span className="nav-icon"><Icon name={item.icon} size={21}/></span><span>{t(item.label)}</span></button>)}
    </nav>;
  }

  function applyAvailableUpdate() {
    if (!availableUpdate) return;
    reloadAfterUpdate.current = true;
    availableUpdate.registration.waiting?.postMessage({ type: 'SKIP_WAITING' });
    setAvailableUpdate(null);
  }

  function deferAvailableUpdate() {
    if (availableUpdate) {
      try { localStorage.setItem('fitflow-update-deferred-version', availableUpdate.version); } catch { /* The notice can still be dismissed for this visit. */ }
    }
    setAvailableUpdate(null);
  }

  const appTitle = selectedWorkout ? t('workoutDetail') : t(tabs.find((item) => item.id === tab)?.label ?? 'navHome');

  return <div className="app-root">
    <div className="app-frame">
      {screen === 'welcome' && WelcomeScreen()}
      {screen === 'onboarding' && OnboardingScreen()}
      {screen === 'app' && <div className="main-app">
        {!adminOpen && Header({ title: appTitle, back: selectedWorkoutId ? () => setSelectedWorkoutId(null) : undefined, detail: Boolean(selectedWorkoutId) })}
        <main className={`app-main${adminOpen ? ' admin-app-main' : ''}`} key={adminOpen ? 'admin' : `${tab}-${selectedWorkoutId ?? ''}`}>
          {adminOpen ? <AdminDashboard db={supabase} language={language} version={APP_VERSION} onBack={() => setAdminOpen(false)} /> : selectedWorkoutId && selectedWorkout ? WorkoutDetail({ id: selectedWorkoutId }) : tab === 'home' ? HomeScreen() : tab === 'explore' ? ExploreScreen() : tab === 'planner' ? PlannerScreen() : tab === 'progress' ? ProgressScreen() : ProfileScreen()}
        </main>
        {!adminOpen && BottomNavigation()}
      </div>}
    </div>
    {availableUpdate && <div className="update-overlay"><section className="update-dialog" role="dialog" aria-modal="true" aria-labelledby="update-title"><span className="update-sparkle" aria-hidden="true">✦</span><p className="eyebrow">{t('updateAvailable')}</p><h2 id="update-title">{t('updateTitle')}</h2><p className="update-copy">{t('updateCopy')}</p><span className="update-version">{t('newVersion')} v{availableUpdate.version}</span><div className="update-actions"><button className="secondary-button" type="button" onClick={deferAvailableUpdate}>{t('maybeLater')}</button><button className="primary-button" type="button" onClick={applyAvailableUpdate}>{t('updateNow')}</button></div></section></div>}
    {authMode && <AuthScreen language={language} initialMode={authMode} onClose={() => setAuthMode(null)} onSuccess={() => { setAuthMode(null); setNotice(language === 'ar' ? 'يا هلا! سجّلت دخولك.' : 'You’re signed in. Welcome!'); }} />}
    <div className="toast" aria-live="polite" aria-atomic="true" data-visible={Boolean(notice)}>{notice}</div>
  </div>;
}
