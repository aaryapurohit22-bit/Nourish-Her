export type Language = 'en' | 'hi' | 'mr';
export type CyclePhaseKey = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';
export type MenopauseStatus = '' | 'none' | 'perimenopause' | 'menopause' | 'postmenopause';
export type PcosStatus = '' | 'yes' | 'no' | 'unsure';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  age: number | null;
  bmi: number | null;
  cyclePhase: CyclePhaseKey | '';
  menopauseStatus: MenopauseStatus;
  pcosStatus: PcosStatus;
  onboardingGoals: string[];
  cycleRegularity: string;
  onboardingCompleted: boolean;
  language: Language;
  timezone: string;
  pushEnabled: boolean;
  pcosOptIn: boolean;
  menopauseOptIn: boolean;
  weightTrackingEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CycleEntry {
  id: string;
  startDate: string;
  endDate: string | null;
  flow: 'spotting' | 'light' | 'medium' | 'heavy';
  mood: string;
  symptoms: string[];
  notes: string;
  createdAt: string;
}

export interface CycleSummary {
  totalLogged: number;
  averageCycleLength: number | null;
  averagePeriodDuration: number | null;
  lastCycleStart: string | null;
  lastCycleEnd: string | null;
  currentCycleDay: number | null;
  estimatedPhase: CyclePhaseKey | null;
  estimatedNextPeriodDate: string | null;
  estimatedNextPeriodEnd: string | null;
  isEstimate: true;
  cycleLengths: Array<{ startDate: string; lengthDays: number }>;
}

export interface SymptomLog {
  id: string;
  domain: 'cycle' | 'pcos' | 'menopause' | 'general';
  logDate: string;
  symptoms: string[];
  mood: string;
  severity: number;
  notes: string;
  createdAt: string;
}

export interface WeightLog {
  id: string;
  logDate: string;
  weight: number;
  unit: 'kg' | 'lb';
  notes: string;
  createdAt: string;
}

export interface MealLog {
  id: string;
  logDate: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  title: string;
  description: string;
  isVegetarian: boolean;
  tags: string[];
  notes: string;
  createdAt: string;
}

export interface HydrationLog {
  id: string;
  logDate: string;
  glasses: number;
  updatedAt: string;
}

export interface HygienePreferences {
  checklist: string[];
  preferredProduct: '' | 'pads' | 'tampons' | 'cups' | 'cloth';
  reminderIntervalHours: number;
}

export interface FitnessLog {
  id: string;
  logDate: string;
  activityType: 'walking' | 'yoga' | 'stretching' | 'strength' | 'cardio' | 'mobility' | 'other';
  title: string;
  durationMinutes: number;
  intensity: 'gentle' | 'moderate' | 'vigorous';
  notes: string;
  createdAt: string;
}

export interface SleepLog {
  id: string;
  logDate: string;
  sleepTime: string;
  wakeTime: string;
  durationMinutes: number;
  quality: number;
  notes: string;
  createdAt: string;
}

export type ReminderCategory =
  | 'period'
  | 'cycle'
  | 'symptoms'
  | 'hydration'
  | 'nutrition'
  | 'hygiene'
  | 'self_care';

export interface Reminder {
  id: string;
  title: string;
  message: string;
  category: ReminderCategory;
  scheduledDate: string | null;
  scheduledTime: string;
  frequency: 'once' | 'daily' | 'weekly' | 'monthly';
  daysOfWeek: number[];
  timezone: string;
  enabled: boolean;
  snoozedUntil: string | null;
  lastTriggeredAt: string | null;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  reminderId: string | null;
  title: string;
  message: string;
  category: string;
  isRead: boolean;
  createdAt: string;
}

export type CommunityCategory = 'periods' | 'pcos' | 'nutrition' | 'menopause' | 'general';

export interface CommunityPost {
  id: string;
  category: CommunityCategory;
  title: string;
  body: string;
  authorDisplayName: string;
  isAnonymous: boolean;
  isOwner: boolean;
  moderationStatus: 'approved' | 'flagged' | 'removed';
  likeCount: number;
  commentCount: number;
  isLiked: boolean;
  isSaved: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CommunityComment {
  id: string;
  postId: string;
  body: string;
  authorDisplayName: string;
  isAnonymous: boolean;
  isOwner: boolean;
  createdAt: string;
}

export interface ProgressSummary {
  days: number;
  cycleSummary: CycleSummary;
  todayHydration: number;
  latestMood: string | null;
  stats: {
    checkInDays: number;
    symptomCount: number;
    mealCount: number;
    movementSessions: number;
    totalMovementMinutes: number;
    sleepEntries: number;
    avgSleepMinutes: number | null;
    avgSleepQuality: number | null;
    avgHydration: number | null;
    activeReminders: number;
  };
  dailyTrends: Array<{
    date: string;
    sleepHours: number | null;
    sleepQuality: number | null;
    movementMinutes: number;
    hydrationGlasses: number;
    symptomCount: number;
  }>;
  upcomingReminders: Reminder[];
}

export function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatMinutes(mins: number | null | undefined): string {
  if (mins === null || mins === undefined || Number.isNaN(mins)) return '—';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
