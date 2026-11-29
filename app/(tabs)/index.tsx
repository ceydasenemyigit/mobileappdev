import React, { useCallback, useMemo, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar, type DateData } from 'react-native-calendars';
import { router, useFocusEffect } from 'expo-router';
import {
  BookOpen,
  BookOpenText,
  Check,
  ChevronDown,
  ChevronUp,
  Feather,
  Pencil,
  Plus,
  Quote,
  RefreshCw,
  Trash2,
} from 'lucide-react-native';

import { HabitIcon } from '@/components/HabitIcon';
import { JournalEditorModal } from '@/components/JournalEditorModal';
import {
  createTodo,
  deleteJournalEntry,
  deleteTodo,
  formatDisplayDate,
  getCalendarSummariesForMonth,
  getDailyQuote,
  getHabitLogsByDate,
  getHabits,
  getJournalEntryByDate,
  getRandomQuote,
  getSavedQuotes,
  getTodayDateString,
  getTodosByDate,
  toggleHabitLog,
  toggleTodo,
  upsertJournalEntry,
} from '@/db/database';
import { useAppTheme } from '@/theme';
import {
  MOOD_OPTIONS,
  type CalendarDaySummary,
  type DailyQuote,
  type DateString,
  type Habit,
  type JournalEntry,
  type TodoItem,
  type UpsertJournalEntryInput,
} from '@/types';

function parseYearMonth(dateStr: DateString): { year: number; month: number } {
  const [year, month] = dateStr.split('-').map(Number);
  return { year, month };
}

export default function HomeScreen() {
  const { isDark, colors } = useAppTheme();
  const today = useMemo(() => getTodayDateString(), []);

  const [selectedDate, setSelectedDate] = useState<DateString>(today);
  const [visibleMonth, setVisibleMonth] = useState(() => parseYearMonth(today));
  const [calendarExpanded, setCalendarExpanded] = useState(true);

  const [monthSummaries, setMonthSummaries] = useState<Record<DateString, CalendarDaySummary>>({});
  const [dailyQuote, setDailyQuote] = useState<DailyQuote | null>(null);
  const [quoteCount, setQuoteCount] = useState(0);

  const [habits, setHabits] = useState<Habit[]>([]);
  const [completedHabitIds, setCompletedHabitIds] = useState<Set<number>>(new Set());

  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [newTodoText, setNewTodoText] = useState('');

  const [journalEntry, setJournalEntry] = useState<JournalEntry | null>(null);
  const [editorVisible, setEditorVisible] = useState(false);

  const loadMonthData = useCallback(async (year: number, month: number) => {
    const summaries = await getCalendarSummariesForMonth(year, month);
    setMonthSummaries(summaries);
  }, []);

  const loadSelectedDateData = useCallback(async (date: DateString) => {
    const [entry, dayTodos, activeHabits, dayHabitLogs] = await Promise.all([
      getJournalEntryByDate(date),
      getTodosByDate(date),
      getHabits(false),
      getHabitLogsByDate(date),
    ]);

    setJournalEntry(entry);
    setTodos(dayTodos);
    setHabits(activeHabits);
    setCompletedHabitIds(new Set(dayHabitLogs.map((log) => log.habit_id)));
  }, []);

  const loadQuoteData = useCallback(async () => {
    const [quote, allQuotes] = await Promise.all([getDailyQuote(today), getSavedQuotes()]);
    setDailyQuote((prev) => (prev && allQuotes.some((q) => q.id === prev.id) ? prev : quote));
    setQuoteCount(allQuotes.length);
  }, [today]);

  useFocusEffect(
    useCallback(() => {
      loadSelectedDateData(selectedDate);
      loadMonthData(visibleMonth.year, visibleMonth.month);
      loadQuoteData();
    }, [
      loadMonthData,
      loadQuoteData,
      loadSelectedDateData,
      selectedDate,
      visibleMonth.month,
      visibleMonth.year,
    ])
  );

  const handleSelectDate = (day: DateData) => {
    setSelectedDate(day.dateString);
    loadSelectedDateData(day.dateString);
  };

  const handleJumpToday = () => {
    setSelectedDate(today);
    const currentYM = parseYearMonth(today);
    setVisibleMonth(currentYM);
    loadSelectedDateData(today);
    loadMonthData(currentYM.year, currentYM.month);
  };

  const handleMonthChange = (month: DateData) => {
    const nextYM = { year: month.year, month: month.month };
    setVisibleMonth(nextYM);
    loadMonthData(nextYM.year, nextYM.month);
  };

  const handleShuffleQuote = async () => {
    const next = await getRandomQuote(dailyQuote?.id);
    if (next) {
      setDailyQuote(next);
    }
  };

  const handleToggleHabit = async (habitId: number) => {
    setCompletedHabitIds((prev) => {
      const next = new Set(prev);
      if (next.has(habitId)) {
        next.delete(habitId);
      } else {
        next.add(habitId);
      }
      return next;
    });

    await toggleHabitLog(habitId, selectedDate);
    loadMonthData(visibleMonth.year, visibleMonth.month);
  };

  const handleAddTodo = async () => {
    const trimmed = newTodoText.trim();
    if (!trimmed) {
      return;
    }
    setNewTodoText('');
    const created = await createTodo({ date: selectedDate, text: trimmed });
    setTodos((prev) => [
      ...prev.filter((t) => !t.is_completed),
      created,
      ...prev.filter((t) => t.is_completed),
    ]);
    loadMonthData(visibleMonth.year, visibleMonth.month);
  };

  const handleToggleTodo = async (id: number) => {
    await toggleTodo(id);
    const updated = await getTodosByDate(selectedDate);
    setTodos(updated);
    loadMonthData(visibleMonth.year, visibleMonth.month);
  };

  const handleDeleteTodo = async (id: number) => {
    setTodos((prev) => prev.filter((item) => item.id !== id));
    await deleteTodo(id);
    loadMonthData(visibleMonth.year, visibleMonth.month);
  };

  const handleSaveJournal = async (input: UpsertJournalEntryInput) => {
    const saved = await upsertJournalEntry(input);
    setJournalEntry(saved);
    loadMonthData(visibleMonth.year, visibleMonth.month);
  };

  const handleDeleteJournal = async (id: number) => {
    await deleteJournalEntry(id);
    setJournalEntry(null);
    loadMonthData(visibleMonth.year, visibleMonth.month);
  };

  const markedDates = useMemo(() => {
    const marks: Record<
      string,
      {
        dots?: Array<{ key: string; color: string; selectedDotColor?: string }>;
        selected?: boolean;
        selectedColor?: string;
        selectedTextColor?: string;
      }
    > = {};

    Object.values(monthSummaries).forEach((summary) => {
      const dots: Array<{ key: string; color: string; selectedDotColor?: string }> = [];
      if (summary.hasJournal) {
        dots.push({
          key: 'journal',
          color: colors.espresso,
          selectedDotColor: colors.espressoText,
        });
      }
      if (summary.completedHabitCount > 0) {
        dots.push({
          key: 'habit',
          color: colors.caramel,
          selectedDotColor: colors.espressoText,
        });
      }
      if (summary.todoCount > 0 || summary.mediaCount > 0) {
        dots.push({
          key: 'todo',
          color: colors.mocha,
          selectedDotColor: colors.espressoText,
        });
      }
      if (dots.length > 0) {
        marks[summary.date] = { dots };
      }
    });

    marks[selectedDate] = {
      ...(marks[selectedDate] ?? {}),
      selected: true,
      selectedColor: colors.espresso,
      selectedTextColor: colors.espressoText,
    };

    return marks;
  }, [colors.caramel, colors.espresso, colors.espressoText, colors.mocha, monthSummaries, selectedDate]);

  const calendarTheme = useMemo(
    () => ({
      backgroundColor: colors.surface,
      calendarBackground: colors.surface,
      textSectionTitleColor: colors.textSecondary,
      selectedDayBackgroundColor: colors.espresso,
      selectedDayTextColor: colors.espressoText,
      todayTextColor: colors.espresso,
      todayBackgroundColor: colors.caramelSoft,
      dayTextColor: colors.textPrimary,
      textDisabledColor: colors.textMuted,
      arrowColor: colors.espresso,
      monthTextColor: colors.textPrimary,
      textDayFontWeight: '500' as const,
      textMonthFontWeight: '700' as const,
      textDayHeaderFontWeight: '600' as const,
      textDayFontSize: 14,
      textMonthFontSize: 16,
      textDayHeaderFontSize: 12,
    }),
    [colors]
  );

  const completedTodosCount = todos.filter((t) => t.is_completed).length;
  const activeMoodOption = journalEntry
    ? MOOD_OPTIONS.find((m) => m.value === journalEntry.mood)
    : null;
  const isViewingToday = selectedDate === today;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Editorial Header */}
          <View style={styles.topHeader}>
            <View>
              <View style={styles.brandRow}>
                <BookOpen size={13} color={colors.espresso} strokeWidth={2.2} />
                <Text style={[styles.brandKicker, { color: colors.textSecondary }]}>
                  DAILYDIARY
                </Text>
              </View>
              <Text style={[styles.dateTitle, { color: colors.textPrimary }]}>
                {formatDisplayDate(selectedDate)}
              </Text>
            </View>

            <View style={styles.headerActions}>
              {!isViewingToday ? (
                <Pressable
                  onPress={handleJumpToday}
                  style={[
                    styles.todayPill,
                    { backgroundColor: colors.espresso },
                  ]}
                >
                  <Text style={[styles.todayPillText, { color: colors.espressoText }]}>Today</Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={() => setCalendarExpanded((prev) => !prev)}
                style={[
                  styles.calendarToggleBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
                accessibilityLabel={calendarExpanded ? 'Collapse calendar' : 'Expand calendar'}
              >
                {calendarExpanded ? (
                  <ChevronUp size={18} color={colors.espresso} />
                ) : (
                  <ChevronDown size={18} color={colors.espresso} />
                )}
              </Pressable>
            </View>
          </View>

          {/* Interactive Monthly Calendar */}
          {calendarExpanded ? (
            <View
              style={[
                styles.card,
                styles.calendarCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Calendar
                key={isDark ? 'calendar-dark' : 'calendar-light'}
                current={selectedDate}
                onDayPress={handleSelectDate}
                onMonthChange={handleMonthChange}
                markingType="multi-dot"
                markedDates={markedDates}
                theme={calendarTheme}
                enableSwipeMonths
              />

              <View style={[styles.legendRow, { borderTopColor: colors.border }]}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.espresso }]} />
                  <Text style={[styles.legendText, { color: colors.textSecondary }]}>Diary</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.caramel }]} />
                  <Text style={[styles.legendText, { color: colors.textSecondary }]}>Habits</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.mocha }]} />
                  <Text style={[styles.legendText, { color: colors.textSecondary }]}>Tasks</Text>
                </View>
              </View>
            </View>
          ) : null}

          {/* D. Daily Quote Banner */}
          <View
            style={[
              styles.quoteBanner,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={[styles.quoteAccentBar, { backgroundColor: colors.caramel }]} />
            <View style={styles.quoteBody}>
              <View style={styles.quoteHeaderRow}>
                <View style={styles.quoteLabelRow}>
                  <Quote size={13} color={colors.espresso} strokeWidth={2.2} />
                  <Text style={[styles.kickerLabel, { color: colors.textSecondary }]}>
                    DAILY QUOTE
                  </Text>
                </View>

                {quoteCount > 1 ? (
                  <Pressable
                    onPress={handleShuffleQuote}
                    hitSlop={10}
                    accessibilityLabel="Shuffle daily quote"
                  >
                    <RefreshCw size={14} color={colors.textSecondary} />
                  </Pressable>
                ) : null}
              </View>

              {dailyQuote ? (
                <>
                  <Text style={[styles.quoteText, { color: colors.textPrimary }]}>
                    “{dailyQuote.quote}”
                  </Text>
                  <Text style={[styles.quoteAttribution, { color: colors.textSecondary }]}>
                    — {dailyQuote.title}, {dailyQuote.creator}
                  </Text>
                </>
              ) : (
                <>
                  <Text style={[styles.quoteText, { color: colors.textPrimary }]}>
                    “Small pages written honestly become the map of a well-lived year.”
                  </Text>
                  <Text style={[styles.quoteAttribution, { color: colors.textSecondary }]}>
                    Save favorite quotes on your Media Shelf to see them here.
                  </Text>
                </>
              )}
            </View>
          </View>

          {/* C. Quick Habit Check-in Strip */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Quick Habits
              </Text>
              <Text style={[styles.sectionMeta, { color: colors.textSecondary }]}>
                {habits.length > 0
                  ? `${completedHabitIds.size}/${habits.length} done`
                  : 'Daily rituals'}
              </Text>
            </View>

            {habits.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.habitsStripContent}
              >
                {habits.map((habit) => {
                  const done = completedHabitIds.has(habit.id);
                  return (
                    <Pressable
                      key={habit.id}
                      onPress={() => handleToggleHabit(habit.id)}
                      style={({ pressed }) => [
                        styles.habitPill,
                        {
                          backgroundColor: done ? colors.espresso : colors.surface,
                          borderColor: done ? colors.espresso : colors.border,
                          opacity: pressed ? 0.86 : 1,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.miniCheckbox,
                          {
                            backgroundColor: done ? colors.espressoText : colors.background,
                            borderColor: done ? colors.espressoText : colors.caramel,
                          },
                        ]}
                      >
                        {done ? (
                          <Check size={11} color={colors.espresso} strokeWidth={3} />
                        ) : (
                          <HabitIcon name={habit.icon} size={11} color={colors.espresso} />
                        )}
                      </View>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.habitPillText,
                          { color: done ? colors.espressoText : colors.textPrimary },
                        ]}
                      >
                        {habit.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : (
              <Pressable
                onPress={() => router.push('/(tabs)/habits')}
                style={[
                  styles.emptyStripCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={[styles.miniCheckbox, { borderColor: colors.caramel }]}>
                  <Plus size={11} color={colors.espresso} strokeWidth={2.5} />
                </View>
                <Text style={[styles.emptyStripText, { color: colors.textSecondary }]}>
                  No habits yet — tap to set up your daily rituals
                </Text>
              </Pressable>
            )}
          </View>

          {/* B. Daily To-Do Checklist ("Tasks") — Rounded Capsule Rows with Espresso Checkboxes */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Tasks</Text>
              {todos.length > 0 ? (
                <View style={[styles.countPill, { backgroundColor: colors.caramelSoft }]}>
                  <Text style={[styles.countPillText, { color: colors.espresso }]}>
                    {completedTodosCount}/{todos.length} done
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Quick Add Task Input */}
            <View
              style={[
                styles.todoInputRow,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <TextInput
                value={newTodoText}
                onChangeText={setNewTodoText}
                placeholder="Add a task for this day..."
                placeholderTextColor={colors.textMuted}
                returnKeyType="done"
                onSubmitEditing={handleAddTodo}
                style={[styles.todoInput, { color: colors.textPrimary }]}
              />
              <Pressable
                onPress={handleAddTodo}
                disabled={!newTodoText.trim()}
                style={[
                  styles.todoAddBtn,
                  {
                    backgroundColor: newTodoText.trim() ? colors.espresso : colors.caramelSoft,
                  },
                ]}
                accessibilityLabel="Add task"
              >
                <Plus
                  size={18}
                  color={newTodoText.trim() ? colors.espressoText : colors.textSecondary}
                  strokeWidth={2.4}
                />
              </Pressable>
            </View>

            {todos.length > 0 ? (
              <View style={styles.todoList}>
                {todos.map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.todoCapsuleRow,
                      { backgroundColor: colors.background, borderColor: colors.border },
                    ]}
                  >
                    <Pressable
                      onPress={() => handleToggleTodo(item.id)}
                      style={styles.todoTapArea}
                    >
                      <View
                        style={[
                          styles.squareCheckbox,
                          {
                            backgroundColor: item.is_completed ? colors.espresso : colors.surface,
                            borderColor: item.is_completed ? colors.espresso : colors.caramel,
                          },
                        ]}
                      >
                        {item.is_completed ? (
                          <Check size={13} color={colors.espressoText} strokeWidth={2.8} />
                        ) : null}
                      </View>
                      <Text
                        style={[
                          styles.todoText,
                          {
                            color: item.is_completed ? colors.textSecondary : colors.textPrimary,
                            textDecorationLine: item.is_completed ? 'line-through' : 'none',
                            opacity: item.is_completed ? 0.72 : 1,
                          },
                        ]}
                      >
                        {item.text}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleDeleteTodo(item.id)}
                      hitSlop={10}
                      style={styles.todoDeleteBtn}
                      accessibilityLabel="Delete task"
                    >
                      <Trash2 size={15} color={colors.textSecondary} />
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={[styles.emptyHintText, { color: colors.textSecondary }]}>
                Nothing on your list for this date yet.
              </Text>
            )}
          </View>

          {/* A. Daily Narrative Journal ("My Day" / Diary) */}
          <View
            style={[
              styles.card,
              styles.journalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <View style={styles.journalTitleCluster}>
                <BookOpenText size={18} color={colors.espresso} strokeWidth={2} />
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>My Day</Text>
              </View>

              {journalEntry ? (
                <Pressable
                  onPress={() => setEditorVisible(true)}
                  style={[styles.editPill, { backgroundColor: colors.caramelSoft }]}
                >
                  <Pencil size={13} color={colors.espresso} strokeWidth={2.2} />
                  <Text style={[styles.editPillText, { color: colors.espresso }]}>Edit</Text>
                </Pressable>
              ) : null}
            </View>

            {journalEntry ? (
              <Pressable onPress={() => setEditorVisible(true)}>
                {activeMoodOption ? (
                  <View style={styles.moodMetaRow}>
                    <View
                      style={[
                        styles.moodBadge,
                        { backgroundColor: colors.background, borderColor: colors.border },
                      ]}
                    >
                      <View
                        style={[styles.moodDot, { backgroundColor: activeMoodOption.color }]}
                      />
                      <Text style={[styles.moodBadgeText, { color: colors.textPrimary }]}>
                        Mood {activeMoodOption.value}/5 · {activeMoodOption.label}
                      </Text>
                    </View>
                  </View>
                ) : null}

                {journalEntry.photo_uri ? (
                  <Image
                    source={{ uri: journalEntry.photo_uri }}
                    style={styles.journalPhoto}
                    resizeMode="cover"
                  />
                ) : null}

                <Text style={[styles.journalHeading, { color: colors.textPrimary }]}>
                  {journalEntry.title}
                </Text>

                {journalEntry.content ? (
                  <Text style={[styles.journalProse, { color: colors.textSecondary }]}>
                    {journalEntry.content}
                  </Text>
                ) : null}
              </Pressable>
            ) : (
              <View style={styles.emptyJournalBox}>
                <Text style={[styles.emptyJournalPrompt, { color: colors.textSecondary }]}>
                  Capture the story of today — what stood out, how you felt, and the moments worth
                  keeping.
                </Text>
                <Pressable
                  onPress={() => setEditorVisible(true)}
                  style={({ pressed }) => [
                    styles.primaryFullPillBtn,
                    {
                      backgroundColor: colors.espresso,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  <Feather size={16} color={colors.espressoText} strokeWidth={2.2} />
                  <Text style={[styles.primaryFullPillBtnText, { color: colors.espressoText }]}>
                    Write Today’s Entry
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <JournalEditorModal
        visible={editorVisible}
        date={selectedDate}
        existingEntry={journalEntry}
        onClose={() => setEditorVisible(false)}
        onSave={handleSaveJournal}
        onDelete={handleDeleteJournal}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 38,
    gap: 16,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  brandKicker: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
  },
  dateTitle: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  todayPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  todayPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  calendarToggleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  calendarCard: {
    padding: 12,
    paddingBottom: 14,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 18,
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '500',
  },
  quoteBanner: {
    flexDirection: 'row',
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  quoteAccentBar: {
    width: 5,
  },
  quoteBody: {
    flex: 1,
    paddingHorizontal: 15,
    paddingVertical: 14,
  },
  quoteHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  quoteLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  kickerLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  quoteText: {
    fontSize: 14,
    lineHeight: 22,
    fontStyle: 'italic',
  },
  quoteAttribution: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 6,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  sectionMeta: {
    fontSize: 12,
    fontWeight: '600',
  },
  habitsStripContent: {
    gap: 8,
    paddingRight: 8,
  },
  habitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    maxWidth: 190,
  },
  miniCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitPillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyStripCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  emptyStripText: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  countPill: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
  },
  countPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  todoInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 5,
    marginBottom: 12,
  },
  todoInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 6,
  },
  todoAddBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todoList: {
    gap: 8,
  },
  todoCapsuleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  todoTapArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
    paddingRight: 8,
  },
  squareCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todoText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
    flex: 1,
  },
  todoDeleteBtn: {
    padding: 4,
  },
  emptyHintText: {
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 10,
  },
  journalCard: {
    padding: 18,
  },
  journalTitleCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  editPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  moodMetaRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  moodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  moodDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  moodBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  journalPhoto: {
    width: '100%',
    height: 188,
    borderRadius: 14,
    marginBottom: 14,
  },
  journalHeading: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginBottom: 8,
  },
  journalProse: {
    fontSize: 15,
    lineHeight: 24,
  },
  emptyJournalBox: {
    gap: 14,
    paddingTop: 2,
  },
  emptyJournalPrompt: {
    fontSize: 14,
    lineHeight: 22,
  },
  primaryFullPillBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 999,
  },
  primaryFullPillBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
