import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';

import type {
  Achievement,
  AchievementCategory,
  CalendarDaySummary,
  CreateAchievementInput,
  CreateHabitInput,
  CreateMediaItemInput,
  CreateTodoInput,
  DailyQuote,
  DateString,
  Habit,
  HabitLog,
  HabitWithStats,
  JournalEntry,
  MediaItem,
  MediaQuote,
  MediaQuoteInput,
  MediaShelfFilter,
  MediaType,
  MoodRating,
  TodoItem,
  TopHabitStreakSummary,
  UpdateAchievementInput,
  UpdateHabitInput,
  UpdateMediaItemInput,
  UpdateTodoInput,
  UpsertJournalEntryInput,
  WeeklyNote,
  YearInReviewStats,
} from '@/types';

const DATABASE_NAME = 'dailydiary.db';
const SCHEMA_VERSION = 4;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let initPromise: Promise<void> | null = null;

// ---------------------------------------------------------------------------
// Raw SQLite Row Shapes
// ---------------------------------------------------------------------------

interface JournalEntryRow {
  id: number;
  date: string;
  title: string;
  content: string;
  mood: number;
  photo_uri: string | null;
  created_at: string;
}

interface TodoRow {
  id: number;
  date: string;
  text: string;
  is_completed: number;
  created_at: string;
}

interface AchievementRow {
  id: number;
  date: string;
  title: string;
  notes: string | null;
  category: string;
  mood: number;
  created_at: string;
}

interface HabitRow {
  id: number;
  name: string;
  icon: string;
  color: string;
  archived: number;
  created_at: string;
}

interface HabitLogRow {
  id: number;
  habit_id: number;
  date: string;
  completed: number;
  created_at: string;
}

interface MediaItemRow {
  id: number;
  type: string;
  title: string;
  creator: string;
  cover_uri: string | null;
  completed_date: string;
  rating: number;
  favorite_quote: string | null;
  notes: string | null;
  created_at: string;
}

interface MediaQuoteRow {
  id: number;
  media_id: number;
  quote_text: string;
  page_number: string | null;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Date & Streak Helpers (Local-time safe, no UTC off-by-one drift)
// ---------------------------------------------------------------------------

export function formatLocalDate(date: Date): DateString {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString(): DateString {
  return formatLocalDate(new Date());
}

export function addDaysToDateString(dateStr: DateString, deltaDays: number): DateString {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + deltaDays);
  return formatLocalDate(date);
}

export function formatDisplayDate(dateStr: DateString): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Computes the ISO-8601 week key (e.g. "2026-W48") for a local YYYY-MM-DD date string.
 * Weeks run Monday through Sunday.
 */
export function getIsoWeekKey(dateStr: DateString): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const dayNum = utcDate.getUTCDay() || 7; // Monday = 1 .. Sunday = 7
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNum);
  const isoYear = utcDate.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const weekNo = Math.ceil(((utcDate.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${isoYear}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Returns a compact Mon–Sun range label (e.g. "Nov 23 – Nov 29") for the ISO week containing `dateStr`.
 */
export function getIsoWeekRangeLabel(dateStr: DateString): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const local = new Date(year, month - 1, day);
  const dayNum = local.getDay() || 7; // Mon=1 .. Sun=7
  const monday = new Date(year, month - 1, day - (dayNum - 1));
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${fmt(monday)} – ${fmt(sunday)}`;
}

function getMonthPrefix(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

function daysBetween(earlier: DateString, later: DateString): number {
  const [y1, m1, d1] = earlier.split('-').map(Number);
  const [y2, m2, d2] = later.split('-').map(Number);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24));
}

/**
 * Computes current and best consecutive-day streaks from sorted unique YYYY-MM-DD dates.
 * A current streak stays active if completed on `referenceDate` OR the day immediately before it.
 */
export function calculateHabitStreaks(
  completedDates: DateString[],
  referenceDate: DateString = getTodayDateString()
): { currentStreak: number; bestStreak: number } {
  if (completedDates.length === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  const uniqueSorted = Array.from(new Set(completedDates)).sort();
  const dateSet = new Set(uniqueSorted);

  let bestStreak = 1;
  let runningStreak = 1;

  for (let i = 1; i < uniqueSorted.length; i += 1) {
    if (daysBetween(uniqueSorted[i - 1], uniqueSorted[i]) === 1) {
      runningStreak += 1;
      if (runningStreak > bestStreak) {
        bestStreak = runningStreak;
      }
    } else {
      runningStreak = 1;
    }
  }

  const yesterday = addDaysToDateString(referenceDate, -1);
  let anchor: DateString | null = null;
  if (dateSet.has(referenceDate)) {
    anchor = referenceDate;
  } else if (dateSet.has(yesterday)) {
    anchor = yesterday;
  }

  let currentStreak = 0;
  if (anchor) {
    let cursor = anchor;
    while (dateSet.has(cursor)) {
      currentStreak += 1;
      cursor = addDaysToDateString(cursor, -1);
    }
  }

  return { currentStreak, bestStreak };
}

// ---------------------------------------------------------------------------
// Row Mappers
// ---------------------------------------------------------------------------

function mapJournalEntry(row: JournalEntryRow): JournalEntry {
  return {
    id: row.id,
    date: row.date,
    title: row.title,
    content: row.content,
    mood: row.mood as MoodRating,
    photo_uri: row.photo_uri,
    created_at: row.created_at,
  };
}

function mapTodo(row: TodoRow): TodoItem {
  return {
    id: row.id,
    date: row.date,
    text: row.text,
    is_completed: row.is_completed === 1,
    created_at: row.created_at,
  };
}

function mapAchievement(row: AchievementRow): Achievement {
  return {
    id: row.id,
    date: row.date,
    title: row.title,
    notes: row.notes,
    category: row.category as AchievementCategory,
    mood: row.mood as MoodRating,
    created_at: row.created_at,
  };
}

function mapHabit(row: HabitRow): Habit {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    color: row.color,
    archived: row.archived === 1,
    created_at: row.created_at,
  };
}

function mapHabitLog(row: HabitLogRow): HabitLog {
  return {
    id: row.id,
    habit_id: row.habit_id,
    date: row.date,
    completed: row.completed === 1,
    created_at: row.created_at,
  };
}

function mapMediaQuote(row: MediaQuoteRow): MediaQuote {
  return {
    id: row.id,
    media_id: row.media_id,
    quote_text: row.quote_text,
    page_number: row.page_number,
    created_at: row.created_at,
  };
}

function mapMediaItem(row: MediaItemRow, quotes: MediaQuote[] = []): MediaItem {
  return {
    id: row.id,
    type: row.type as MediaType,
    title: row.title,
    creator: row.creator,
    cover_uri: row.cover_uri,
    completed_date: row.completed_date,
    rating: row.rating,
    favorite_quote: row.favorite_quote ?? quotes[0]?.quote_text ?? null,
    quotes,
    notes: row.notes,
    created_at: row.created_at,
  };
}

// ---------------------------------------------------------------------------
// Connection & Schema Initialization
// ---------------------------------------------------------------------------

export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DATABASE_NAME);
  }
  return dbPromise;
}

export function initDatabase(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const db = await getDatabase();

      if (Platform.OS !== 'web') {
        await db.execAsync('PRAGMA journal_mode = WAL;');
      }

      await db.execAsync(`
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS weekly_notes (
          week_key TEXT PRIMARY KEY,
          content TEXT NOT NULL,
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS journal_entries (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          date TEXT NOT NULL UNIQUE,
          title TEXT NOT NULL,
          content TEXT NOT NULL,
          mood INTEGER NOT NULL CHECK (mood BETWEEN 1 AND 5),
          photo_uri TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS todos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          date TEXT NOT NULL,
          text TEXT NOT NULL,
          is_completed INTEGER NOT NULL DEFAULT 0 CHECK (is_completed IN (0, 1)),
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS achievements (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          date TEXT NOT NULL,
          title TEXT NOT NULL,
          notes TEXT,
          category TEXT NOT NULL DEFAULT 'Personal',
          mood INTEGER NOT NULL CHECK (mood BETWEEN 1 AND 5),
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS habits (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          icon TEXT NOT NULL DEFAULT 'CheckCircle2',
          color TEXT NOT NULL DEFAULT '#4A7C59',
          archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1)),
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS habit_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          habit_id INTEGER NOT NULL,
          date TEXT NOT NULL,
          completed INTEGER NOT NULL DEFAULT 1 CHECK (completed IN (0, 1)),
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE (habit_id, date),
          FOREIGN KEY (habit_id) REFERENCES habits (id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS media_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          type TEXT NOT NULL CHECK (type IN ('book', 'movie', 'series')),
          title TEXT NOT NULL,
          creator TEXT NOT NULL,
          cover_uri TEXT,
          completed_date TEXT NOT NULL,
          rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
          favorite_quote TEXT,
          notes TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS media_quotes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          media_id INTEGER NOT NULL,
          quote_text TEXT NOT NULL,
          page_number TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (media_id) REFERENCES media_items (id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_journal_entries_date ON journal_entries (date);
        CREATE INDEX IF NOT EXISTS idx_todos_date ON todos (date);
        CREATE INDEX IF NOT EXISTS idx_achievements_date ON achievements (date);
        CREATE INDEX IF NOT EXISTS idx_habit_logs_date ON habit_logs (date);
        CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_date ON habit_logs (habit_id, date);
        CREATE INDEX IF NOT EXISTS idx_media_items_completed_date ON media_items (completed_date);
        CREATE INDEX IF NOT EXISTS idx_media_items_type ON media_items (type);
        CREATE INDEX IF NOT EXISTS idx_media_quotes_media_id ON media_quotes (media_id);

        INSERT INTO media_quotes (media_id, quote_text, page_number)
        SELECT m.id, TRIM(m.favorite_quote), NULL
        FROM media_items m
        WHERE m.favorite_quote IS NOT NULL
          AND TRIM(m.favorite_quote) != ''
          AND NOT EXISTS (
            SELECT 1 FROM media_quotes q WHERE q.media_id = m.id
          );

        PRAGMA user_version = ${SCHEMA_VERSION};
      `);
    })().catch((error) => {
      initPromise = null;
      throw error;
    });
  }

  return initPromise;
}

async function getReadyDb(): Promise<SQLite.SQLiteDatabase> {
  await initDatabase();
  return getDatabase();
}

// ---------------------------------------------------------------------------
// Weekly Notes CRUD (`weekly_notes`)
// ---------------------------------------------------------------------------

export async function getWeeklyNote(weekKey: string): Promise<WeeklyNote | null> {
  const db = await getReadyDb();
  const row = await db.getFirstAsync<WeeklyNote>(
    `SELECT week_key, content, updated_at FROM weekly_notes WHERE week_key = ?`,
    [weekKey]
  );
  return row ?? null;
}

export async function upsertWeeklyNote(weekKey: string, content: string): Promise<WeeklyNote> {
  const db = await getReadyDb();
  const cleanContent = content.trim();

  await db.runAsync(
    `INSERT INTO weekly_notes (week_key, content, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(week_key) DO UPDATE SET
       content = excluded.content,
       updated_at = datetime('now')`,
    [weekKey, cleanContent]
  );

  const saved = await db.getFirstAsync<WeeklyNote>(
    `SELECT week_key, content, updated_at FROM weekly_notes WHERE week_key = ?`,
    [weekKey]
  );

  if (!saved) {
    throw new Error('Failed to retrieve saved weekly note.');
  }
  return saved;
}

export async function deleteWeeklyNote(weekKey: string): Promise<void> {
  const db = await getReadyDb();
  await db.runAsync(`DELETE FROM weekly_notes WHERE week_key = ?`, [weekKey]);
}

// ---------------------------------------------------------------------------
// Daily Narrative Journal CRUD (`journal_entries`)
// ---------------------------------------------------------------------------

export async function upsertJournalEntry(input: UpsertJournalEntryInput): Promise<JournalEntry> {
  const db = await getReadyDb();
  const cleanTitle = input.title.trim();
  const cleanContent = input.content.trim();
  const cleanPhoto = input.photo_uri ?? null;

  await db.runAsync(
    `INSERT INTO journal_entries (date, title, content, mood, photo_uri)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(date) DO UPDATE SET
       title = excluded.title,
       content = excluded.content,
       mood = excluded.mood,
       photo_uri = excluded.photo_uri`,
    [input.date, cleanTitle, cleanContent, input.mood, cleanPhoto]
  );

  const saved = await db.getFirstAsync<JournalEntryRow>(
    `SELECT * FROM journal_entries WHERE date = ?`,
    [input.date]
  );

  if (!saved) {
    throw new Error('Failed to retrieve saved journal entry.');
  }

  return mapJournalEntry(saved);
}

export async function getJournalEntryByDate(date: DateString): Promise<JournalEntry | null> {
  const db = await getReadyDb();
  const row = await db.getFirstAsync<JournalEntryRow>(
    `SELECT * FROM journal_entries WHERE date = ?`,
    [date]
  );
  return row ? mapJournalEntry(row) : null;
}

export async function getJournalEntriesByMonth(
  year: number,
  month: number
): Promise<JournalEntry[]> {
  const db = await getReadyDb();
  const prefix = `${getMonthPrefix(year, month)}%`;
  const rows = await db.getAllAsync<JournalEntryRow>(
    `SELECT * FROM journal_entries WHERE date LIKE ? ORDER BY date DESC`,
    [prefix]
  );
  return rows.map(mapJournalEntry);
}

export async function getAllJournalEntries(): Promise<JournalEntry[]> {
  const db = await getReadyDb();
  const rows = await db.getAllAsync<JournalEntryRow>(
    `SELECT * FROM journal_entries ORDER BY date DESC`
  );
  return rows.map(mapJournalEntry);
}

export async function deleteJournalEntry(id: number): Promise<void> {
  const db = await getReadyDb();
  await db.runAsync(`DELETE FROM journal_entries WHERE id = ?`, [id]);
}

// ---------------------------------------------------------------------------
// Daily To-Do Checklist CRUD (`todos`)
// ---------------------------------------------------------------------------

export async function createTodo(input: CreateTodoInput): Promise<TodoItem> {
  const db = await getReadyDb();
  const result = await db.runAsync(
    `INSERT INTO todos (date, text, is_completed) VALUES (?, ?, 0)`,
    [input.date, input.text.trim()]
  );

  const created = await db.getFirstAsync<TodoRow>(`SELECT * FROM todos WHERE id = ?`, [
    result.lastInsertRowId,
  ]);

  if (!created) {
    throw new Error('Failed to retrieve newly created task.');
  }

  return mapTodo(created);
}

export async function getTodosByDate(date: DateString): Promise<TodoItem[]> {
  const db = await getReadyDb();
  const rows = await db.getAllAsync<TodoRow>(
    `SELECT * FROM todos WHERE date = ? ORDER BY is_completed ASC, created_at ASC, id ASC`,
    [date]
  );
  return rows.map(mapTodo);
}

export async function toggleTodo(id: number): Promise<TodoItem | null> {
  const db = await getReadyDb();
  const existing = await db.getFirstAsync<TodoRow>(`SELECT * FROM todos WHERE id = ?`, [id]);
  if (!existing) {
    return null;
  }

  const nextCompleted = existing.is_completed === 1 ? 0 : 1;
  await db.runAsync(`UPDATE todos SET is_completed = ? WHERE id = ?`, [nextCompleted, id]);

  const updated = await db.getFirstAsync<TodoRow>(`SELECT * FROM todos WHERE id = ?`, [id]);
  return updated ? mapTodo(updated) : null;
}

export async function updateTodo(id: number, input: UpdateTodoInput): Promise<TodoItem | null> {
  const db = await getReadyDb();
  const existing = await db.getFirstAsync<TodoRow>(`SELECT * FROM todos WHERE id = ?`, [id]);
  if (!existing) {
    return null;
  }

  const nextText = input.text !== undefined ? input.text.trim() : existing.text;
  const nextCompleted =
    input.is_completed !== undefined ? (input.is_completed ? 1 : 0) : existing.is_completed;

  await db.runAsync(`UPDATE todos SET text = ?, is_completed = ? WHERE id = ?`, [
    nextText,
    nextCompleted,
    id,
  ]);

  const updated = await db.getFirstAsync<TodoRow>(`SELECT * FROM todos WHERE id = ?`, [id]);
  return updated ? mapTodo(updated) : null;
}

export async function deleteTodo(id: number): Promise<void> {
  const db = await getReadyDb();
  await db.runAsync(`DELETE FROM todos WHERE id = ?`, [id]);
}

// ---------------------------------------------------------------------------
// Achievements CRUD
// ---------------------------------------------------------------------------

export async function createAchievement(input: CreateAchievementInput): Promise<Achievement> {
  const db = await getReadyDb();
  const result = await db.runAsync(
    `INSERT INTO achievements (date, title, notes, category, mood)
     VALUES (?, ?, ?, ?, ?)`,
    [
      input.date,
      input.title.trim(),
      input.notes?.trim() ? input.notes.trim() : null,
      input.category,
      input.mood,
    ]
  );

  const created = await db.getFirstAsync<AchievementRow>(
    `SELECT * FROM achievements WHERE id = ?`,
    [result.lastInsertRowId]
  );

  if (!created) {
    throw new Error('Failed to retrieve newly created achievement.');
  }

  return mapAchievement(created);
}

export async function getAchievementsByDate(date: DateString): Promise<Achievement[]> {
  const db = await getReadyDb();
  const rows = await db.getAllAsync<AchievementRow>(
    `SELECT * FROM achievements WHERE date = ? ORDER BY created_at DESC, id DESC`,
    [date]
  );
  return rows.map(mapAchievement);
}

export async function getAchievementsByMonth(year: number, month: number): Promise<Achievement[]> {
  const db = await getReadyDb();
  const prefix = `${getMonthPrefix(year, month)}%`;
  const rows = await db.getAllAsync<AchievementRow>(
    `SELECT * FROM achievements WHERE date LIKE ? ORDER BY date DESC, created_at DESC`,
    [prefix]
  );
  return rows.map(mapAchievement);
}

export async function getAllAchievements(): Promise<Achievement[]> {
  const db = await getReadyDb();
  const rows = await db.getAllAsync<AchievementRow>(
    `SELECT * FROM achievements ORDER BY date DESC, created_at DESC`
  );
  return rows.map(mapAchievement);
}

export async function updateAchievement(
  id: number,
  input: UpdateAchievementInput
): Promise<Achievement | null> {
  const db = await getReadyDb();
  const existing = await db.getFirstAsync<AchievementRow>(
    `SELECT * FROM achievements WHERE id = ?`,
    [id]
  );

  if (!existing) {
    return null;
  }

  const nextDate = input.date ?? existing.date;
  const nextTitle = input.title !== undefined ? input.title.trim() : existing.title;
  const nextNotes =
    input.notes !== undefined
      ? input.notes?.trim()
        ? input.notes.trim()
        : null
      : existing.notes;
  const nextCategory = input.category ?? existing.category;
  const nextMood = input.mood ?? existing.mood;

  await db.runAsync(
    `UPDATE achievements
     SET date = ?, title = ?, notes = ?, category = ?, mood = ?
     WHERE id = ?`,
    [nextDate, nextTitle, nextNotes, nextCategory, nextMood, id]
  );

  const updated = await db.getFirstAsync<AchievementRow>(
    `SELECT * FROM achievements WHERE id = ?`,
    [id]
  );

  return updated ? mapAchievement(updated) : null;
}

export async function deleteAchievement(id: number): Promise<void> {
  const db = await getReadyDb();
  await db.runAsync(`DELETE FROM achievements WHERE id = ?`, [id]);
}

// ---------------------------------------------------------------------------
// Habits CRUD
// ---------------------------------------------------------------------------

export async function createHabit(input: CreateHabitInput): Promise<Habit> {
  const db = await getReadyDb();
  const result = await db.runAsync(
    `INSERT INTO habits (name, icon, color) VALUES (?, ?, ?)`,
    [input.name.trim(), input.icon, input.color]
  );

  const created = await db.getFirstAsync<HabitRow>(
    `SELECT * FROM habits WHERE id = ?`,
    [result.lastInsertRowId]
  );

  if (!created) {
    throw new Error('Failed to retrieve newly created habit.');
  }

  return mapHabit(created);
}

export async function getHabits(includeArchived = false): Promise<Habit[]> {
  const db = await getReadyDb();
  const query = includeArchived
    ? `SELECT * FROM habits ORDER BY archived ASC, created_at ASC, id ASC`
    : `SELECT * FROM habits WHERE archived = 0 ORDER BY created_at ASC, id ASC`;

  const rows = await db.getAllAsync<HabitRow>(query);
  return rows.map(mapHabit);
}

export async function getHabitById(id: number): Promise<Habit | null> {
  const db = await getReadyDb();
  const row = await db.getFirstAsync<HabitRow>(`SELECT * FROM habits WHERE id = ?`, [id]);
  return row ? mapHabit(row) : null;
}

export async function updateHabit(id: number, input: UpdateHabitInput): Promise<Habit | null> {
  const db = await getReadyDb();
  const existing = await db.getFirstAsync<HabitRow>(`SELECT * FROM habits WHERE id = ?`, [id]);

  if (!existing) {
    return null;
  }

  const nextName = input.name !== undefined ? input.name.trim() : existing.name;
  const nextIcon = input.icon ?? existing.icon;
  const nextColor = input.color ?? existing.color;
  const nextArchived =
    input.archived !== undefined ? (input.archived ? 1 : 0) : existing.archived;

  await db.runAsync(
    `UPDATE habits SET name = ?, icon = ?, color = ?, archived = ? WHERE id = ?`,
    [nextName, nextIcon, nextColor, nextArchived, id]
  );

  const updated = await db.getFirstAsync<HabitRow>(`SELECT * FROM habits WHERE id = ?`, [id]);
  return updated ? mapHabit(updated) : null;
}

export async function deleteHabit(id: number): Promise<void> {
  const db = await getReadyDb();
  await db.runAsync(`DELETE FROM habits WHERE id = ?`, [id]);
}

// ---------------------------------------------------------------------------
// Habit Logs CRUD & Streak Queries
// ---------------------------------------------------------------------------

/**
 * Toggles completion for a habit on a given date and returns the new completion state.
 */
export async function toggleHabitLog(habitId: number, date: DateString): Promise<boolean> {
  const db = await getReadyDb();
  const existing = await db.getFirstAsync<HabitLogRow>(
    `SELECT * FROM habit_logs WHERE habit_id = ? AND date = ?`,
    [habitId, date]
  );

  if (existing && existing.completed === 1) {
    await db.runAsync(`DELETE FROM habit_logs WHERE id = ?`, [existing.id]);
    return false;
  }

  await db.runAsync(
    `INSERT INTO habit_logs (habit_id, date, completed)
     VALUES (?, ?, 1)
     ON CONFLICT(habit_id, date) DO UPDATE SET completed = 1`,
    [habitId, date]
  );
  return true;
}

export async function setHabitLog(
  habitId: number,
  date: DateString,
  completed: boolean
): Promise<void> {
  const db = await getReadyDb();
  if (!completed) {
    await db.runAsync(`DELETE FROM habit_logs WHERE habit_id = ? AND date = ?`, [habitId, date]);
    return;
  }

  await db.runAsync(
    `INSERT INTO habit_logs (habit_id, date, completed)
     VALUES (?, ?, 1)
     ON CONFLICT(habit_id, date) DO UPDATE SET completed = 1`,
    [habitId, date]
  );
}

export async function getHabitLogsByDate(date: DateString): Promise<HabitLog[]> {
  const db = await getReadyDb();
  const rows = await db.getAllAsync<HabitLogRow>(
    `SELECT * FROM habit_logs WHERE date = ? AND completed = 1`,
    [date]
  );
  return rows.map(mapHabitLog);
}

export async function getHabitLogsByMonth(year: number, month: number): Promise<HabitLog[]> {
  const db = await getReadyDb();
  const prefix = `${getMonthPrefix(year, month)}%`;
  const rows = await db.getAllAsync<HabitLogRow>(
    `SELECT * FROM habit_logs WHERE date LIKE ? AND completed = 1 ORDER BY date ASC`,
    [prefix]
  );
  return rows.map(mapHabitLog);
}

export async function getHabitLogsForHabit(habitId: number): Promise<HabitLog[]> {
  const db = await getReadyDb();
  const rows = await db.getAllAsync<HabitLogRow>(
    `SELECT * FROM habit_logs WHERE habit_id = ? AND completed = 1 ORDER BY date ASC`,
    [habitId]
  );
  return rows.map(mapHabitLog);
}

export async function getHabitsWithStats(
  referenceDate: DateString = getTodayDateString(),
  includeArchived = false
): Promise<HabitWithStats[]> {
  const db = await getReadyDb();
  const habits = await getHabits(includeArchived);

  if (habits.length === 0) {
    return [];
  }

  const allLogs = await db.getAllAsync<{ habit_id: number; date: string }>(
    `SELECT habit_id, date FROM habit_logs WHERE completed = 1 ORDER BY date ASC`
  );

  const datesByHabit = new Map<number, DateString[]>();
  for (const log of allLogs) {
    const list = datesByHabit.get(log.habit_id);
    if (list) {
      list.push(log.date);
    } else {
      datesByHabit.set(log.habit_id, [log.date]);
    }
  }

  return habits.map((habit) => {
    const completedDates = datesByHabit.get(habit.id) ?? [];
    const { currentStreak, bestStreak } = calculateHabitStreaks(completedDates, referenceDate);

    return {
      ...habit,
      currentStreak,
      bestStreak,
      completedDates,
      completedToday: completedDates.includes(referenceDate),
    };
  });
}

// ---------------------------------------------------------------------------
// Media Shelf CRUD & Multi-Quote Support (`media_items` & `media_quotes`)
// ---------------------------------------------------------------------------

function normalizeQuoteInputs(
  quotes?: MediaQuoteInput[],
  fallbackQuote?: string | null
): MediaQuoteInput[] {
  if (quotes !== undefined) {
    return quotes
      .map((q) => ({
        quote_text: q.quote_text.trim(),
        page_number: q.page_number?.trim() ? q.page_number.trim() : null,
      }))
      .filter((q) => q.quote_text.length > 0);
  }
  const trimmed = fallbackQuote?.trim();
  if (trimmed) {
    return [{ quote_text: trimmed, page_number: null }];
  }
  return [];
}

export async function createMediaItem(input: CreateMediaItemInput): Promise<MediaItem> {
  const db = await getReadyDb();
  const clampedRating = Math.min(5, Math.max(1, Math.round(input.rating)));
  const cleanedQuotes = normalizeQuoteInputs(input.quotes, input.favorite_quote);
  const primaryQuote = cleanedQuotes[0]?.quote_text ?? null;

  const result = await db.runAsync(
    `INSERT INTO media_items (
      type, title, creator, cover_uri, completed_date, rating, favorite_quote, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.type,
      input.title.trim(),
      input.creator.trim(),
      input.cover_uri ?? null,
      input.completed_date,
      clampedRating,
      primaryQuote,
      input.notes?.trim() ? input.notes.trim() : null,
    ]
  );

  const mediaId = result.lastInsertRowId;

  for (const q of cleanedQuotes) {
    await db.runAsync(
      `INSERT INTO media_quotes (media_id, quote_text, page_number) VALUES (?, ?, ?)`,
      [mediaId, q.quote_text, q.page_number ?? null]
    );
  }

  const created = await getMediaItemById(mediaId);
  if (!created) {
    throw new Error('Failed to retrieve newly created media item.');
  }

  return created;
}

export async function getMediaItems(filter: MediaShelfFilter = 'all'): Promise<MediaItem[]> {
  const db = await getReadyDb();

  let query = `SELECT * FROM media_items ORDER BY completed_date DESC, id DESC`;
  if (filter === 'book') {
    query = `SELECT * FROM media_items WHERE type = 'book' ORDER BY completed_date DESC, id DESC`;
  } else if (filter === 'screen') {
    query = `SELECT * FROM media_items WHERE type IN ('movie', 'series') ORDER BY completed_date DESC, id DESC`;
  }

  const [rows, quoteRows] = await Promise.all([
    db.getAllAsync<MediaItemRow>(query),
    db.getAllAsync<MediaQuoteRow>(`SELECT * FROM media_quotes ORDER BY id ASC`),
  ]);

  const quotesByMedia = new Map<number, MediaQuote[]>();
  for (const q of quoteRows) {
    const mapped = mapMediaQuote(q);
    const list = quotesByMedia.get(q.media_id);
    if (list) {
      list.push(mapped);
    } else {
      quotesByMedia.set(q.media_id, [mapped]);
    }
  }

  return rows.map((row) => mapMediaItem(row, quotesByMedia.get(row.id) ?? []));
}

export async function getMediaItemById(id: number): Promise<MediaItem | null> {
  const db = await getReadyDb();
  const [row, quoteRows] = await Promise.all([
    db.getFirstAsync<MediaItemRow>(`SELECT * FROM media_items WHERE id = ?`, [id]),
    db.getAllAsync<MediaQuoteRow>(`SELECT * FROM media_quotes WHERE media_id = ? ORDER BY id ASC`, [
      id,
    ]),
  ]);

  if (!row) {
    return null;
  }

  return mapMediaItem(row, quoteRows.map(mapMediaQuote));
}

export async function updateMediaItem(
  id: number,
  input: UpdateMediaItemInput
): Promise<MediaItem | null> {
  const db = await getReadyDb();
  const existing = await db.getFirstAsync<MediaItemRow>(
    `SELECT * FROM media_items WHERE id = ?`,
    [id]
  );

  if (!existing) {
    return null;
  }

  const nextType = input.type ?? existing.type;
  const nextTitle = input.title !== undefined ? input.title.trim() : existing.title;
  const nextCreator = input.creator !== undefined ? input.creator.trim() : existing.creator;
  const nextCover = input.cover_uri !== undefined ? input.cover_uri : existing.cover_uri;
  const nextCompletedDate = input.completed_date ?? existing.completed_date;
  const nextRating =
    input.rating !== undefined ? Math.min(5, Math.max(1, Math.round(input.rating))) : existing.rating;
  const nextNotes =
    input.notes !== undefined
      ? input.notes?.trim()
        ? input.notes.trim()
        : null
      : existing.notes;

  const shouldUpdateQuotes = input.quotes !== undefined || input.favorite_quote !== undefined;
  let nextFavoriteQuote = existing.favorite_quote;

  if (shouldUpdateQuotes) {
    const cleanedQuotes = normalizeQuoteInputs(input.quotes, input.favorite_quote);
    nextFavoriteQuote = cleanedQuotes[0]?.quote_text ?? null;

    await db.runAsync(`DELETE FROM media_quotes WHERE media_id = ?`, [id]);
    for (const q of cleanedQuotes) {
      await db.runAsync(
        `INSERT INTO media_quotes (media_id, quote_text, page_number) VALUES (?, ?, ?)`,
        [id, q.quote_text, q.page_number ?? null]
      );
    }
  }

  await db.runAsync(
    `UPDATE media_items
     SET type = ?, title = ?, creator = ?, cover_uri = ?, completed_date = ?, rating = ?, favorite_quote = ?, notes = ?
     WHERE id = ?`,
    [
      nextType,
      nextTitle,
      nextCreator,
      nextCover,
      nextCompletedDate,
      nextRating,
      nextFavoriteQuote,
      nextNotes,
      id,
    ]
  );

  return getMediaItemById(id);
}

export async function addMediaQuote(
  mediaId: number,
  quoteText: string,
  pageNumber?: string | null
): Promise<MediaQuote> {
  const db = await getReadyDb();
  const cleanText = quoteText.trim();
  const cleanPage = pageNumber?.trim() ? pageNumber.trim() : null;

  const result = await db.runAsync(
    `INSERT INTO media_quotes (media_id, quote_text, page_number) VALUES (?, ?, ?)`,
    [mediaId, cleanText, cleanPage]
  );

  // Sync favorite_quote if previously empty
  await db.runAsync(
    `UPDATE media_items SET favorite_quote = ? WHERE id = ? AND (favorite_quote IS NULL OR TRIM(favorite_quote) = '')`,
    [cleanText, mediaId]
  );

  const created = await db.getFirstAsync<MediaQuoteRow>(
    `SELECT * FROM media_quotes WHERE id = ?`,
    [result.lastInsertRowId]
  );
  if (!created) {
    throw new Error('Failed to retrieve newly created quote.');
  }
  return mapMediaQuote(created);
}

export async function deleteMediaQuote(quoteId: number, mediaId?: number): Promise<void> {
  const db = await getReadyDb();
  await db.runAsync(`DELETE FROM media_quotes WHERE id = ?`, [quoteId]);

  if (mediaId !== undefined) {
    const firstRemaining = await db.getFirstAsync<{ quote_text: string }>(
      `SELECT quote_text FROM media_quotes WHERE media_id = ? ORDER BY id ASC LIMIT 1`,
      [mediaId]
    );
    await db.runAsync(`UPDATE media_items SET favorite_quote = ? WHERE id = ?`, [
      firstRemaining?.quote_text ?? null,
      mediaId,
    ]);
  }
}

export async function deleteMediaItem(id: number): Promise<void> {
  const db = await getReadyDb();
  await db.runAsync(`DELETE FROM media_items WHERE id = ?`, [id]);
}

export async function getSavedQuotes(): Promise<DailyQuote[]> {
  const db = await getReadyDb();
  const rows = await db.getAllAsync<{
    id: number;
    media_id: number;
    quote_text: string;
    page_number: string | null;
    title: string;
    creator: string;
    type: string;
    completed_date: string;
  }>(
    `SELECT q.id, q.media_id, q.quote_text, q.page_number, m.title, m.creator, m.type, m.completed_date
     FROM media_quotes q
     INNER JOIN media_items m ON m.id = q.media_id
     WHERE TRIM(q.quote_text) != ''
     ORDER BY m.completed_date DESC, q.id DESC`
  );

  return rows.map((row) => ({
    id: row.id,
    media_id: row.media_id,
    quote: row.quote_text,
    page_number: row.page_number,
    title: row.title,
    creator: row.creator,
    type: row.type as MediaType,
    completed_date: row.completed_date,
  }));
}

/**
 * Deterministically picks one quote for the requested calendar date so the banner stays stable all day.
 */
export async function getDailyQuote(
  date: DateString = getTodayDateString()
): Promise<DailyQuote | null> {
  const quotes = await getSavedQuotes();
  if (quotes.length === 0) {
    return null;
  }

  const dateHash = date.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7);
  const index = Math.abs(dateHash) % quotes.length;
  return quotes[index];
}

/**
 * Picks a random saved quote from the user's archive, avoiding repeating `excludeId` when possible.
 */
export async function getRandomQuote(excludeId?: number): Promise<DailyQuote | null> {
  const quotes = await getSavedQuotes();
  if (quotes.length === 0) {
    return null;
  }
  const pool =
    excludeId !== undefined && quotes.length > 1
      ? quotes.filter((q) => q.id !== excludeId)
      : quotes;
  const randomIndex = Math.floor(Math.random() * pool.length);
  return pool[randomIndex];
}

// ---------------------------------------------------------------------------
// Calendar & Year in Review Aggregations
// ---------------------------------------------------------------------------

export async function getCalendarSummariesForMonth(
  year: number,
  month: number
): Promise<Record<DateString, CalendarDaySummary>> {
  const db = await getReadyDb();
  const prefix = `${getMonthPrefix(year, month)}%`;

  const [journalCounts, todoCounts, achievementCounts, habitCounts, mediaCounts] =
    await Promise.all([
      db.getAllAsync<{ date: string; count: number }>(
        `SELECT date, COUNT(*) as count FROM journal_entries WHERE date LIKE ? GROUP BY date`,
        [prefix]
      ),
      db.getAllAsync<{ date: string; total: number; completed: number }>(
        `SELECT date, COUNT(*) as total, SUM(is_completed) as completed FROM todos WHERE date LIKE ? GROUP BY date`,
        [prefix]
      ),
      db.getAllAsync<{ date: string; count: number }>(
        `SELECT date, COUNT(*) as count FROM achievements WHERE date LIKE ? GROUP BY date`,
        [prefix]
      ),
      db.getAllAsync<{ date: string; count: number }>(
        `SELECT date, COUNT(*) as count FROM habit_logs WHERE date LIKE ? AND completed = 1 GROUP BY date`,
        [prefix]
      ),
      db.getAllAsync<{ date: string; count: number }>(
        `SELECT completed_date as date, COUNT(*) as count FROM media_items WHERE completed_date LIKE ? GROUP BY completed_date`,
        [prefix]
      ),
    ]);

  const summaries: Record<DateString, CalendarDaySummary> = {};

  const ensureDate = (date: DateString): CalendarDaySummary => {
    if (!summaries[date]) {
      summaries[date] = {
        date,
        hasJournal: false,
        journalCount: 0,
        todoCount: 0,
        completedTodoCount: 0,
        achievementCount: 0,
        completedHabitCount: 0,
        mediaCount: 0,
      };
    }
    return summaries[date];
  };

  for (const row of journalCounts) {
    const entry = ensureDate(row.date);
    entry.journalCount = row.count;
    entry.hasJournal = row.count > 0;
  }
  for (const row of todoCounts) {
    const entry = ensureDate(row.date);
    entry.todoCount = row.total;
    entry.completedTodoCount = row.completed ?? 0;
  }
  for (const row of achievementCounts) {
    ensureDate(row.date).achievementCount = row.count;
  }
  for (const row of habitCounts) {
    ensureDate(row.date).completedHabitCount = row.count;
  }
  for (const row of mediaCounts) {
    ensureDate(row.date).mediaCount = row.count;
  }

  return summaries;
}

export async function getYearInReviewStats(
  year: number = new Date().getFullYear()
): Promise<YearInReviewStats> {
  const db = await getReadyDb();
  const yearPrefix = `${year}-%`;

  const [
    journalSummary,
    todoSummary,
    achievementSummary,
    categoryRows,
    mediaCounts,
    habitCheckInRow,
    quoteCountRow,
    habits,
    yearHabitLogs,
  ] = await Promise.all([
    db.getFirstAsync<{ total: number; avg_mood: number | null }>(
      `SELECT COUNT(*) as total, AVG(mood) as avg_mood FROM journal_entries WHERE date LIKE ?`,
      [yearPrefix]
    ),
    db.getFirstAsync<{ completed: number }>(
      `SELECT COUNT(*) as completed FROM todos WHERE date LIKE ? AND is_completed = 1`,
      [yearPrefix]
    ),
    db.getFirstAsync<{ total: number; avg_mood: number | null }>(
      `SELECT COUNT(*) as total, AVG(mood) as avg_mood FROM achievements WHERE date LIKE ?`,
      [yearPrefix]
    ),
    db.getAllAsync<{ category: string; count: number }>(
      `SELECT category, COUNT(*) as count FROM achievements WHERE date LIKE ? GROUP BY category`,
      [yearPrefix]
    ),
    db.getAllAsync<{ type: string; count: number }>(
      `SELECT type, COUNT(*) as count FROM media_items WHERE completed_date LIKE ? GROUP BY type`,
      [yearPrefix]
    ),
    db.getFirstAsync<{ total: number }>(
      `SELECT COUNT(*) as total FROM habit_logs WHERE date LIKE ? AND completed = 1`,
      [yearPrefix]
    ),
    db.getFirstAsync<{ total: number }>(
      `SELECT COUNT(*) as total
       FROM media_quotes
       WHERE TRIM(quote_text) != ''`
    ),
    getHabits(true),
    db.getAllAsync<{ habit_id: number; date: string }>(
      `SELECT habit_id, date FROM habit_logs WHERE date LIKE ? AND completed = 1 ORDER BY date ASC`,
      [yearPrefix]
    ),
  ]);

  const categoryBreakdown: Record<string, number> = {};
  for (const row of categoryRows) {
    categoryBreakdown[row.category] = row.count;
  }

  let booksRead = 0;
  let moviesAndSeriesWatched = 0;
  for (const row of mediaCounts) {
    if (row.type === 'book') {
      booksRead += row.count;
    } else if (row.type === 'movie' || row.type === 'series') {
      moviesAndSeriesWatched += row.count;
    }
  }

  const logsByHabit = new Map<number, DateString[]>();
  for (const log of yearHabitLogs) {
    const existing = logsByHabit.get(log.habit_id);
    if (existing) {
      existing.push(log.date);
    } else {
      logsByHabit.set(log.habit_id, [log.date]);
    }
  }

  let topHabitStreak: TopHabitStreakSummary | null = null;
  for (const habit of habits) {
    const dates = logsByHabit.get(habit.id) ?? [];
    const { bestStreak } = calculateHabitStreaks(dates);
    if (bestStreak > 0 && (!topHabitStreak || bestStreak > topHabitStreak.streak)) {
      topHabitStreak = {
        habitId: habit.id,
        habitName: habit.name,
        habitColor: habit.color,
        habitIcon: habit.icon,
        streak: bestStreak,
      };
    }
  }

  const moodSource = journalSummary?.avg_mood ?? achievementSummary?.avg_mood ?? null;

  return {
    year,
    totalJournalEntries: journalSummary?.total ?? 0,
    totalCompletedTodos: todoSummary?.completed ?? 0,
    totalAchievements: achievementSummary?.total ?? 0,
    averageMood: moodSource != null ? Math.round(moodSource * 10) / 10 : null,
    booksRead,
    moviesAndSeriesWatched,
    totalHabitCheckIns: habitCheckInRow?.total ?? 0,
    topHabitStreak,
    quotesCount: quoteCountRow?.total ?? 0,
    categoryBreakdown,
  };
}

/**
 * Returns sorted descending years that contain any logged activity, always including the current and previous year.
 */
export async function getAvailableActivityYears(): Promise<number[]> {
  const db = await getReadyDb();
  const currentYear = new Date().getFullYear();
  const yearSet = new Set<number>([currentYear, currentYear - 1]);

  const rows = await db.getAllAsync<{ yr: string }>(`
    SELECT substr(date, 1, 4) as yr FROM journal_entries
    UNION
    SELECT substr(date, 1, 4) as yr FROM todos
    UNION
    SELECT substr(date, 1, 4) as yr FROM habit_logs
    UNION
    SELECT substr(completed_date, 1, 4) as yr FROM media_items
  `);

  for (const row of rows) {
    const parsed = Number(row.yr);
    if (Number.isInteger(parsed) && parsed >= 2000 && parsed <= 2100) {
      yearSet.add(parsed);
    }
  }

  return Array.from(yearSet).sort((a, b) => b - a);
}
