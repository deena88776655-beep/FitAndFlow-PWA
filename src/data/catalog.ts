import type { ActivityId, BuiltInWorkoutId, EquipmentId, GoalId, WorkoutCategory, WorkoutInterval } from '../types';

export interface WorkoutVideo {
  id: string;
  title: string;
  creator: string;
  creatorUrl: string;
  originalUrl: string;
  language: 'en';
}

export interface Workout {
  id: BuiltInWorkoutId;
  minutes: number;
  goal: GoalId;
  activity: ActivityId;
  category: WorkoutCategory;
  level: 'beginner' | 'intermediate' | 'all';
  equipment: EquipmentId[];
  languages: ('en' | 'ar')[];
  instructor: { en: string; ar: string };
  instructions: { en: string[]; ar: string[] };
  instructorUrl?: string;
  video?: WorkoutVideo;
  intervals: WorkoutInterval[];
}

const intervals = (warm: number, moveOne: number, rest: number, moveTwo: number) => [
  { name: 'warmup', seconds: warm, kind: 'move' as const },
  { name: 'movementOne', seconds: moveOne, kind: 'move' as const },
  { name: 'restBreak', seconds: rest, kind: 'rest' as const },
  { name: 'movementTwo', seconds: moveTwo, kind: 'move' as const },
];

export const workouts: Workout[] = [
  { id: 'steadyStrength', minutes: 20, goal: 'strength', activity: 'strength', category: 'strength', level: 'beginner', equipment: ['none'], languages: ['en', 'ar'], instructor: { en: 'Fit & Flow movement guide', ar: 'دليل الحركة من Fit & Flow' }, instructions: { en: ['Warm up with easy shoulder rolls and relaxed marching.', 'Try comfortable sit-to-stands, then wall push-ups. Rest between moves.', 'Finish with gentle arm reaches and an easy walk around the room.'], ar: ['ابدأ بلفّ الكتوف ومشي خفيف بمكانك.', 'جرّب تقوم وتقعد من كرسي، وبعدها ضغط خفيف على الجدار. خذ راحتك بين الحركتين.', 'اختم بمدّ اليدين ومشي هادي حول الغرفة.'] }, video: { id: 'dcKwz_C8pkg', title: '15 Min BEGINNER Full Bodyweight Strength Workout', creator: 'Sunny Health & Fitness', creatorUrl: 'https://www.youtube.com/@SunnyHealthFitness', originalUrl: 'https://www.youtube.com/watch?v=dcKwz_C8pkg', language: 'en' }, intervals: intervals(120, 420, 60, 600) },
  { id: 'morningMobility', minutes: 12, goal: 'flexibility', activity: 'mobility', category: 'stretching', level: 'beginner', equipment: ['none', 'chair'], languages: ['en', 'ar'], instructor: { en: 'Fit & Flow movement guide', ar: 'دليل الحركة من Fit & Flow' }, instructions: { en: ['Sit or stand comfortably and take a few calm breaths.', 'Circle your shoulders, gently turn your upper body, and reach each arm overhead.', 'Finish with easy ankle circles and a relaxed full-body stretch.'], ar: ['اجلس أو وقف بطريقة تريحك وخذ كم نفس هادي.', 'لفّ كتوفك، وحرّك جسمك شوي يمين ويسار، ومدّ كل يد لفوق بهدوء.', 'اختم بلفّ الكواحل وتمدد خفيف للجسم كله.'] }, video: { id: 'LOmgwJhVDEg', title: 'Standing Yoga Stretch | 10-Minute Full Body Reset', creator: 'Yoga With Adriene', creatorUrl: 'https://www.youtube.com/@yogawithadriene', originalUrl: 'https://www.youtube.com/watch?v=LOmgwJhVDEg', language: 'en' }, intervals: intervals(90, 210, 30, 390) },
  { id: 'walkReset', minutes: 18, goal: 'energy', activity: 'walking', category: 'walking', level: 'all', equipment: ['none'], languages: ['en', 'ar'], instructor: { en: 'Fit & Flow movement guide', ar: 'دليل الحركة من Fit & Flow' }, instructions: { en: ['Choose a familiar, comfortable route or walk indoors.', 'Start slowly, then settle into a pace where you can speak comfortably.', 'Slow down for the last few minutes. Turn back whenever you like.'], ar: ['اختَر طريق تعرفه أو تمشّى داخل البيت.', 'ابدأ على مهلك، وبعدها امشِ بسرعة تقدر معها تسولف براحة.', 'خفف مشيك بآخر الدقايق، وارجع متى ما ودك.'] }, video: { id: 'YPf2KpGHFM4', title: '10 Minute Gentle Walking Exercise | Nature Walk at Home', creator: 'More Life Health', creatorUrl: 'https://www.youtube.com/@MoreLifeHealth', originalUrl: 'https://www.youtube.com/watch?v=YPf2KpGHFM4', language: 'en' }, intervals: intervals(120, 360, 60, 540) },
  { id: 'pilatesFlow', minutes: 20, goal: 'wellness', activity: 'pilates', category: 'pilates', level: 'beginner', equipment: ['mat'], languages: ['en', 'ar'], instructor: { en: 'Move With Nicole', ar: 'Move With Nicole' }, instructions: { en: ['Set up a clear space and use a mat if you have one.', 'Move slowly, keep breathing, and choose a smaller range whenever you need.', 'Rest or skip any movement that feels uncomfortable.'], ar: ['جهّز لك مساحة فاضية، واستخدم بساط إذا عندك.', 'تحرك بهدوء وخلك تتنفس، وصغّر الحركة إذا احتجت.', 'خذ استراحة أو اترك أي حركة ما تريحك.'] }, instructorUrl: 'https://www.youtube.com/@MoveWithNicole', video: { id: 'NyP_waVgL1w', title: '25 MIN Full Body Pilates Workout for Beginners (No Equipment)', creator: 'Move With Nicole', creatorUrl: 'https://www.youtube.com/@MoveWithNicole', originalUrl: 'https://www.youtube.com/watch?v=NyP_waVgL1w', language: 'en' }, intervals: intervals(120, 480, 60, 540) },
  { id: 'gentleYoga', minutes: 15, goal: 'flexibility', activity: 'yoga', category: 'yoga', level: 'beginner', equipment: ['mat'], languages: ['en', 'ar'], instructor: { en: 'Yoga With Adriene', ar: 'Yoga With Adriene' }, instructions: { en: ['Find a steady, comfortable surface and keep your knees soft.', 'Try a gentle forward fold and an easy cat-cow stretch, only as far as feels good.', 'Rest in a seated position and breathe normally.'], ar: ['اختَر مكان ثابت ومريح، وخلك مرتاح بدون شدّ على الركب.', 'جرّب انحناءة خفيفة وتمدد القطة والبقرة، على قد اللي يريحك.', 'اختم بجلوس هادي وتنفس طبيعي.'] }, instructorUrl: 'https://www.youtube.com/@yogawithadriene', video: { id: 'pWobp3phsEU', title: 'Yoga For Beginners — The Basics', creator: 'Yoga With Adriene', creatorUrl: 'https://www.youtube.com/@yogawithadriene', originalUrl: 'https://www.youtube.com/watch?v=pWobp3phsEU', language: 'en' }, intervals: intervals(90, 330, 45, 435) },
  { id: 'coreBasics', minutes: 16, goal: 'strength', activity: 'strength', category: 'strength', level: 'all', equipment: ['mat'], languages: ['en', 'ar'], instructor: { en: 'Fit & Flow movement guide', ar: 'دليل الحركة من Fit & Flow' }, instructions: { en: ['Lie or sit in a comfortable position and begin with relaxed breathing.', 'Try a few gentle bridges or seated knee lifts, with a pause between sets.', 'Finish with a light stretch. Stop if you feel pain or dizzy.'], ar: ['استلقِ أو اجلس بطريقة تريحك وابدأ بتنفس هادي.', 'جرّب كم حركة جسر خفيفة أو رفع ركبة وأنت جالس، وخذ راحة بينهم.', 'اختم بتمدد بسيط، ووقف إذا حسّيت بألم أو دوخة.'] }, video: { id: 'RhR-E85GJSw', title: '10 Minute Daily Core Exercises (Seated)', creator: 'More Life Health', creatorUrl: 'https://www.youtube.com/@MoreLifeHealth', originalUrl: 'https://www.youtube.com/watch?v=RhR-E85GJSw', language: 'en' }, intervals: intervals(90, 330, 45, 495) },
  { id: 'easyDance', minutes: 15, goal: 'energy', activity: 'dance', category: 'dance', level: 'beginner', equipment: ['none'], languages: ['en', 'ar'], instructor: { en: 'Fit & Flow movement guide', ar: 'دليل الحركة من Fit & Flow' }, instructions: { en: ['Make a little clear space and choose music you enjoy.', 'Step side to side, sway, or make up your own low-impact moves.', 'Slow down when you want; there are no moves to keep up with.'], ar: ['فضّي لك مساحة بسيطة واختَر أغنية تحبها.', 'خطوة يمين ويسار، تمايل، أو سوّ حركاتك الهادية.', 'خفف متى ما ودك؛ ما فيه حركات لازم تلحق عليها.'] }, video: { id: 'q-Yld2CjayI', title: '15 Min Low Impact Dance Workout for Beginners', creator: 'Cruz Control Fitness', creatorUrl: 'https://www.youtube.com/@cruzcontrolfitness', originalUrl: 'https://www.youtube.com/watch?v=q-Yld2CjayI', language: 'en' }, intervals: intervals(120, 300, 60, 420) },
  { id: 'lowImpactFlow', minutes: 14, goal: 'wellness', activity: 'mobility', category: 'lowImpact', level: 'beginner', equipment: ['chair'], languages: ['en', 'ar'], instructor: { en: 'Fit & Flow movement guide', ar: 'دليل الحركة من Fit & Flow' }, instructions: { en: ['Use a stable chair and sit tall with both feet supported.', 'Try slow seated marches, gentle arm reaches, and ankle circles.', 'Pause whenever you like and keep the movements comfortable.'], ar: ['استخدم كرسي ثابت واجلس باستقامة ورجولك على الأرض.', 'جرّب رفع الركب بالتناوب وأنت جالس، ومدّ يدينك، ولفّ كواحلك.', 'وقف وخذ راحتك متى ما ودك، وخلك على حركة مريحة.'] }, video: { id: '4wjmCDk_Plo', title: '10-Minute Beginner Chair Workout', creator: 'More Life Health', creatorUrl: 'https://www.youtube.com/@MoreLifeHealth', originalUrl: 'https://www.youtube.com/watch?v=4wjmCDk_Plo', language: 'en' }, intervals: intervals(90, 270, 45, 435) },
  { id: 'windDown', minutes: 10, goal: 'wellness', activity: 'relaxation', category: 'relaxation', level: 'all', equipment: ['none'], languages: ['en', 'ar'], instructor: { en: 'Fit & Flow movement guide', ar: 'دليل الحركة من Fit & Flow' }, instructions: { en: ['Sit or lie somewhere comfortable and let your shoulders soften.', 'Breathe normally and gently stretch your hands, neck, and legs if that feels good.', 'Finish whenever you feel ready. No need to force deeper breaths.'], ar: ['اجلس أو استلقِ بمكان يريحك ورخّ كتوفك.', 'تنفس بشكل طبيعي ومدّ يدينك ورقبتك ورجولك إذا كان مريح لك.', 'اختم متى ما حسّيت إنك جاهز. ما يحتاج تعمّق نفسك غصب.'] }, video: { id: 'VpW33Celubg', title: '10-Minute Yoga For Self Care', creator: 'Yoga With Adriene', creatorUrl: 'https://www.youtube.com/@yogawithadriene', originalUrl: 'https://www.youtube.com/watch?v=VpW33Celubg', language: 'en' }, intervals: intervals(60, 240, 60, 240) },
];

export const workoutCategories: WorkoutCategory[] = ['pilates', 'yoga', 'stretching', 'walking', 'dance', 'strength', 'lowImpact', 'relaxation'];
export const equipmentIds: EquipmentId[] = ['none', 'mat', 'chair', 'lightWeights'];
export const goalIds: GoalId[] = ['strength', 'flexibility', 'energy', 'wellness'];
export const activityIds: ActivityId[] = ['pilates', 'yoga', 'walking', 'strength', 'mobility'];
export const experienceIds = ['beginner', 'returning', 'experienced'] as const;

export const safeMovementNotes: Record<'warmup' | 'movementOne' | 'movementTwo' | 'restBreak', { en: string; ar: string }> = {
  warmup: { en: 'Start gently and find a comfortable pace.', ar: 'ابدأ بهدوء وخذ الحركة على راحتك.' },
  movementOne: { en: 'Move in a range that feels comfortable. Pausing is always okay.', ar: 'تحرك بالمدى اللي يريحك، وعادي توقف متى ما احتجت.' },
  movementTwo: { en: 'Keep your breath easy and skip anything that feels uncomfortable.', ar: 'خلّ نفسك هادي واترك أي حركة ما تريحك.' },
  restBreak: { en: 'Take a breather, sip water if you like, and continue only if it feels good.', ar: 'خذ لك نفس، واشرب موية إذا ودك، وكمل بس إذا كنت مرتاح.' },
};
