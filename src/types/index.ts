/**
 * ISO calendar date string in local time: "YYYY-MM-DD"
 */
export type DateString = string;

/**
 * Mood score for daily journal entries (1 = Rough, 5 = Radiant)
 */
export type MoodRating = 1 | 2 | 3 | 4 | 5;

export const MOOD_OPTIONS: ReadonlyArray<{
  value: MoodRating;
  label: string;
  shortLabel: string;
  color: string;
}> = [
  { value: 1, label: 'Rough', shortLabel: 'Rough', color: '#D96B5C' },
  { value: 2, label: 'Low', shortLabel: 'Low', color: '#C9845B' },
  { value: 3, label: 'Steady', shortLabel: 'Steady', color: '#E0B973' },
  { value: 4, label: 'Good', shortLabel: 'Good', color: '#76A373' },
  { value: 5, label: 'Radiant', shortLabel: 'Radiant', color: '#A3C99A' },
] as const;

/**
 * Shared note for an ISO calendar week (e.g., "2026-W48") stored in `weekly_notes`.
 */
export interface WeeklyNote {
  week_key: string;
  content: string;
  updated_at: string;
}

export const ACHIEVEMENT_CATEGORIES = [
  'Work',
  'Personal',
  'Health',
  'Learning',
  'Creative',
  'Social',
  'Other',
] as const;

export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number];

/**
 * Daily narrative journal ("My Day" / Diary) entry stored in `journal_entries`.
 */
export interface JournalEntry {
  id: number;
  date: DateString;
  title: string;
  content: string;
  mood: MoodRating;
  photo_uri: string | null;
  created_at: string;
}

export interface UpsertJournalEntryInput {
  date: DateString;
  title: string;
  content: string;
  mood: MoodRating;
  photo_uri?: string | null;
}

/**
 * Daily checkable task stored in `todos`.
 */
export interface TodoItem {
  id: number;
  date: DateString;
  text: string;
  is_completed: boolean;
  created_at: string;
}

export interface CreateTodoInput {
  date: DateString;
  text: string;
}

export interface UpdateTodoInput {
  text?: string;
  is_completed?: boolean;
}

/**
 * Legacy/optional structured achievement log entry.
 */
export interface Achievement {
  id: number;
  date: DateString;
  title: string;
  notes: string | null;
  category: AchievementCategory;
  mood: MoodRating;
  created_at: string;
}

export interface CreateAchievementInput {
  date: DateString;
  title: string;
  notes?: string | null;
  category: AchievementCategory;
  mood: MoodRating;
}

export interface UpdateAchievementInput {
  date?: DateString;
  title?: string;
  notes?: string | null;
  category?: AchievementCategory;
  mood?: MoodRating;
}

/**
 * Tracked recurring habit definition.
 */
export interface Habit {
  id: number;
  name: string;
  icon: string;
  color: string;
  archived: boolean;
  created_at: string;
}

export interface CreateHabitInput {
  name: string;
  icon: string;
  color: string;
}

export interface UpdateHabitInput {
  name?: string;
  icon?: string;
  color?: string;
  archived?: boolean;
}

/**
 * Completion log linking a habit to a calendar date.
 */
export interface HabitLog {
  id: number;
  habit_id: number;
  date: DateString;
  completed: boolean;
  created_at: string;
}

/**
 * Enriched habit model with streak metrics and logged completion dates.
 */
export interface HabitWithStats extends Habit {
  currentStreak: number;
  bestStreak: number;
  completedDates: DateString[];
  completedToday: boolean;
}

export type MediaType = 'book' | 'movie' | 'series';

export type MediaShelfFilter = 'all' | 'book' | 'screen';

/**
 * Individual quote saved for a book, movie, or series (with optional page number for books).
 */
export interface MediaQuote {
  id: number;
  media_id: number;
  quote_text: string;
  page_number: string | null;
  created_at: string;
}

export interface MediaQuoteInput {
  quote_text: string;
  page_number?: string | null;
}

/**
 * Completed book, movie, or series archived on the Media Shelf.
 */
export interface MediaItem {
  id: number;
  type: MediaType;
  title: string;
  creator: string;
  cover_uri: string | null;
  completed_date: DateString;
  rating: number; // 1 to 5
  favorite_quote: string | null;
  quotes: MediaQuote[];
  notes: string | null;
  created_at: string;
}

export interface CreateMediaItemInput {
  type: MediaType;
  title: string;
  creator: string;
  cover_uri?: string | null;
  completed_date: DateString;
  rating: number;
  favorite_quote?: string | null;
  quotes?: MediaQuoteInput[];
  notes?: string | null;
}

export interface UpdateMediaItemInput {
  type?: MediaType;
  title?: string;
  creator?: string;
  cover_uri?: string | null;
  completed_date?: DateString;
  rating?: number;
  favorite_quote?: string | null;
  quotes?: MediaQuoteInput[];
  notes?: string | null;
}

/**
 * Saved quote surfaced in the Insights "Quotes Jar".
 */
export interface DailyQuote {
  id: number;
  media_id: number;
  quote: string;
  page_number: string | null;
  title: string;
  creator: string;
  type: MediaType;
  completed_date: DateString;
}

/**
 * Per-day activity counts used to render indicator dots on the monthly calendar.
 */
export interface CalendarDaySummary {
  date: DateString;
  hasJournal: boolean;
  journalCount: number;
  todoCount: number;
  completedTodoCount: number;
  achievementCount: number;
  completedHabitCount: number;
  mediaCount: number;
}

export interface TopHabitStreakSummary {
  habitId: number;
  habitName: string;
  habitColor: string;
  habitIcon: string;
  streak: number;
}

/**
 * Aggregated statistics powering the Year in Review dashboard.
 */
export interface YearInReviewStats {
  year: number;
  totalJournalEntries: number;
  totalCompletedTodos: number;
  totalAchievements: number;
  averageMood: number | null;
  booksRead: number;
  moviesAndSeriesWatched: number;
  totalHabitCheckIns: number;
  topHabitStreak: TopHabitStreakSummary | null;
  quotesCount: number;
  categoryBreakdown: Record<string, number>;
}
