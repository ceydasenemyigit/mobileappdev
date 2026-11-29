import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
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
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import {
  Check,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react-native';

import { HabitIcon } from '@/components/HabitIcon';
import { useAppLock } from '@/components/LockScreen';
import { PixelCat, PixelLeaf } from '@/components/PixelArt';
import {
  createTodo,
  deleteJournalEntry,
  deleteTodo,
  formatDisplayDate,
  getCalendarSummariesForMonth,
  getHabitLogsByDate,
  getHabits,
  getIsoWeekKey,
  getIsoWeekRangeLabel,
  getJournalEntryByDate,
  getTodayDateString,
  getTodosByDate,
  getWeeklyNote,
  toggleHabitLog,
  toggleTodo,
  upsertJournalEntry,
  upsertWeeklyNote,
} from '@/db/database';
import { useAppTheme } from '@/theme';
import {
  MOOD_OPTIONS,
  type CalendarDaySummary,
  type DateString,
  type Habit,
  type JournalEntry,
  type MoodRating,
  type TodoItem,
} from '@/types';

function parseYearMonth(dateStr: DateString): { year: number; month: number } {
  const [year, month] = dateStr.split('-').map(Number);
  return { year, month };
}

export default function HomeScreen() {
  const { colors, fontPixel } = useAppTheme();
  const { suppressNextLock } = useAppLock();
  const today = useMemo(() => getTodayDateString(), []);

  const [selectedDate, setSelectedDate] = useState<DateString>(today);
  const [visibleMonth, setVisibleMonth] = useState(() => parseYearMonth(today));
  const [calendarExpanded, setCalendarExpanded] = useState(true);

  const [monthSummaries, setMonthSummaries] = useState<Record<DateString, CalendarDaySummary>>({});

  // Weekly Notes state (keyed by ISO week of selectedDate, collapsed by default)
  const currentWeekKey = useMemo(() => getIsoWeekKey(selectedDate), [selectedDate]);
  const currentWeekNumber = useMemo(
    () => Number(currentWeekKey.split('-W')[1] ?? 1),
    [currentWeekKey]
  );
  const currentWeekRange = useMemo(() => getIsoWeekRangeLabel(selectedDate), [selectedDate]);
  const [weeklyNoteExpanded, setWeeklyNoteExpanded] = useState(false);
  const [weeklyNoteText, setWeeklyNoteText] = useState('');
  const [savedWeeklyNoteText, setSavedWeeklyNoteText] = useState('');
  const [savingWeeklyNote, setSavingWeeklyNote] = useState(false);

  // Quick Habits & Daily Tasks state
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completedHabitIds, setCompletedHabitIds] = useState<Set<number>>(new Set());
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [newTodoText, setNewTodoText] = useState('');

  // Inline Pixel Forest Journal Card state
  const [journalEntry, setJournalEntry] = useState<JournalEntry | null>(null);
  const [entryTitle, setEntryTitle] = useState('');
  const [entryContent, setEntryContent] = useState('');
  const [entryMood, setEntryMood] = useState<MoodRating>(4);
  const [entryPhotoUri, setEntryPhotoUri] = useState<string | null>(null);
  const [submittingEntry, setSubmittingEntry] = useState(false);
  const [entryJustSaved, setEntryJustSaved] = useState(false);

  const loadMonthData = useCallback(async (year: number, month: number) => {
    const summaries = await getCalendarSummariesForMonth(year, month);
    setMonthSummaries(summaries);
  }, []);

  const loadSelectedDateData = useCallback(async (date: DateString) => {
    const weekKey = getIsoWeekKey(date);
    const [entry, dayTodos, activeHabits, dayHabitLogs, weekly] = await Promise.all([
      getJournalEntryByDate(date),
      getTodosByDate(date),
      getHabits(false),
      getHabitLogsByDate(date),
      getWeeklyNote(weekKey),
    ]);

    setJournalEntry(entry);
    setEntryTitle(entry?.title ?? '');
    setEntryContent(entry?.content ?? '');
    setEntryMood(entry?.mood ?? 4);
    setEntryPhotoUri(entry?.photo_uri ?? null);
    setEntryJustSaved(false);

    setTodos(dayTodos);
    setHabits(activeHabits);
    setCompletedHabitIds(new Set(dayHabitLogs.map((log) => log.habit_id)));

    const wContent = weekly?.content ?? '';
    setWeeklyNoteText(wContent);
    setSavedWeeklyNoteText(wContent);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSelectedDateData(selectedDate);
      loadMonthData(visibleMonth.year, visibleMonth.month);
    }, [loadMonthData, loadSelectedDateData, selectedDate, visibleMonth.month, visibleMonth.year])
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

  const handleSaveWeeklyNote = async () => {
    setSavingWeeklyNote(true);
    try {
      const saved = await upsertWeeklyNote(currentWeekKey, weeklyNoteText);
      setWeeklyNoteText(saved.content);
      setSavedWeeklyNoteText(saved.content);
      setWeeklyNoteExpanded(false);
    } catch (error) {
      console.error('Failed to save weekly note:', error);
      Alert.alert('Save Error', 'Could not save your weekly note.');
    } finally {
      setSavingWeeklyNote(false);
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

  const handlePickJournalPhoto = async () => {
    suppressNextLock();
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Needed', 'Allow photo library access to attach a photo memory.');
      return;
    }
    suppressNextLock();
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 10],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setEntryPhotoUri(result.assets[0].uri);
      setEntryJustSaved(false);
    }
  };

  const handleSubmitJournal = async () => {
    if (!entryTitle.trim() && !entryContent.trim()) {
      Alert.alert('Empty Entry', 'Write a title or a few thoughts about your day first.');
      return;
    }

    setSubmittingEntry(true);
    try {
      const saved = await upsertJournalEntry({
        date: selectedDate,
        title: entryTitle.trim() || 'Forest Note',
        content: entryContent.trim(),
        mood: entryMood,
        photo_uri: entryPhotoUri,
      });
      setJournalEntry(saved);
      setEntryTitle(saved.title);
      setEntryContent(saved.content);
      setEntryJustSaved(true);
      loadMonthData(visibleMonth.year, visibleMonth.month);
    } catch (error) {
      console.error('Failed to save journal entry:', error);
      Alert.alert('Save Error', 'Could not save your journal entry.');
    } finally {
      setSubmittingEntry(false);
    }
  };

  const handleDeleteJournal = () => {
    if (!journalEntry) {
      return;
    }
    Alert.alert('Delete Entry', 'Remove this day’s journal entry permanently?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteJournalEntry(journalEntry.id);
          setJournalEntry(null);
          setEntryTitle('');
          setEntryContent('');
          setEntryMood(4);
          setEntryPhotoUri(null);
          setEntryJustSaved(false);
          loadMonthData(visibleMonth.year, visibleMonth.month);
        },
      },
    ]);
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
        dots.push({ key: 'journal', color: colors.surfaceLight, selectedDotColor: '#FFFFFF' });
      }
      if (summary.completedHabitCount > 0) {
        dots.push({ key: 'habit', color: colors.accent, selectedDotColor: '#FFFFFF' });
      }
      if (summary.todoCount > 0 || summary.mediaCount > 0) {
        dots.push({ key: 'todo', color: colors.accentGold, selectedDotColor: '#FFFFFF' });
      }
      if (dots.length > 0) {
        marks[summary.date] = { dots };
      }
    });

    marks[selectedDate] = {
      ...(marks[selectedDate] ?? {}),
      selected: true,
      selectedColor: colors.primary,
      selectedTextColor: '#FFFFFF',
    };

    return marks;
  }, [colors.accent, colors.accentGold, colors.primary, colors.surfaceLight, monthSummaries, selectedDate]);

  const calendarTheme = useMemo(
    () => ({
      backgroundColor: colors.surface,
      calendarBackground: colors.surface,
      textSectionTitleColor: colors.textSecondary,
      selectedDayBackgroundColor: colors.primary,
      selectedDayTextColor: '#FFFFFF',
      todayTextColor: colors.accentGold,
      dayTextColor: colors.textPrimary,
      textDisabledColor: '#4E634D',
      arrowColor: colors.accent,
      monthTextColor: colors.surfaceLight,
      textDayFontFamily: fontPixel,
      textMonthFontFamily: fontPixel,
      textDayHeaderFontFamily: fontPixel,
      textDayFontWeight: '600' as const,
      textMonthFontWeight: '700' as const,
      textDayHeaderFontWeight: '700' as const,
      textDayFontSize: 13,
      textMonthFontSize: 15,
      textDayHeaderFontSize: 11,
    }),
    [colors, fontPixel]
  );

  const completedTodosCount = todos.filter((t) => t.is_completed).length;
  const isViewingToday = selectedDate === today;
  const weeklyNoteDirty = weeklyNoteText.trim() !== savedWeeklyNoteText.trim();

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
          {/* Top Pixel Header with Cat Mascot Badge */}
          <View style={styles.topHeader}>
            <View style={styles.brandCluster}>
              <PixelCat variant="badge" size={40} />
              <View>
                <Text
                  style={[styles.brandKicker, { color: colors.accent, fontFamily: fontPixel }]}
                >
                  DAILYDIARY
                </Text>
                <Text
                  style={[styles.dateTitle, { color: colors.textPrimary, fontFamily: fontPixel }]}
                >
                  {formatDisplayDate(selectedDate)}
                </Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              {!isViewingToday ? (
                <Pressable
                  onPress={handleJumpToday}
                  style={[
                    styles.todayBtn,
                    { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
                  ]}
                >
                  <Text
                    style={[styles.todayBtnText, { color: colors.textOnLight, fontFamily: fontPixel }]}
                  >
                    Today
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={() => setCalendarExpanded((prev) => !prev)}
                style={[
                  styles.calendarToggleBtn,
                  { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                ]}
                accessibilityLabel={calendarExpanded ? 'Collapse calendar' : 'Expand calendar'}
              >
                {calendarExpanded ? (
                  <ChevronUp size={18} color={colors.surfaceLight} />
                ) : (
                  <ChevronDown size={18} color={colors.surfaceLight} />
                )}
              </Pressable>
            </View>
          </View>

          {/* Interactive Monthly Calendar (Deep Pine Pixel Frame) */}
          {calendarExpanded ? (
            <View
              style={[
                styles.pixelPanel,
                styles.calendarPanel,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <Calendar
                key="forest-pixel-calendar"
                current={selectedDate}
                onDayPress={handleSelectDate}
                onMonthChange={handleMonthChange}
                markingType="multi-dot"
                markedDates={markedDates}
                theme={calendarTheme}
                enableSwipeMonths
              />

              <View style={[styles.legendRow, { borderTopColor: colors.surfaceElevated }]}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendPixel, { backgroundColor: colors.surfaceLight }]} />
                  <Text
                    style={[styles.legendText, { color: colors.textSecondary, fontFamily: fontPixel }]}
                  >
                    Diary
                  </Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendPixel, { backgroundColor: colors.accent }]} />
                  <Text
                    style={[styles.legendText, { color: colors.textSecondary, fontFamily: fontPixel }]}
                  >
                    Habits
                  </Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendPixel, { backgroundColor: colors.accentGold }]} />
                  <Text
                    style={[styles.legendText, { color: colors.textSecondary, fontFamily: fontPixel }]}
                  >
                    Tasks
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          {/* Compact, Expandable Weekly Notes Bar Directly Below Calendar */}
          <View
            style={[
              styles.weeklyCompactCard,
              { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
            ]}
          >
            <Pressable
              onPress={() => setWeeklyNoteExpanded((prev) => !prev)}
              style={styles.weeklyCompactHeader}
              accessibilityLabel={`Toggle Weekly Notes for Week ${currentWeekNumber}`}
            >
              <View style={styles.weeklyTitleCluster}>
                <PixelLeaf size={16} />
                <View style={styles.weeklyTitleTextWrap}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.panelTitle,
                      { color: colors.textPrimary, fontFamily: fontPixel },
                    ]}
                  >
                    Weekly Notes (Week {currentWeekNumber})
                  </Text>
                  <Text
                    style={[
                      styles.weekRangeCompact,
                      { color: colors.textMuted, fontFamily: fontPixel },
                    ]}
                  >
                    {currentWeekKey} · {currentWeekRange}
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => setWeeklyNoteExpanded((prev) => !prev)}
                hitSlop={8}
                style={[
                  styles.weeklyActionBtn,
                  {
                    backgroundColor: weeklyNoteExpanded
                      ? colors.surfaceElevated
                      : savedWeeklyNoteText
                        ? colors.surfaceLight
                        : colors.primary,
                    borderColor: colors.pixelBorder,
                  },
                ]}
                accessibilityLabel={
                  weeklyNoteExpanded
                    ? 'Collapse weekly notes'
                    : savedWeeklyNoteText
                      ? 'Edit weekly note'
                      : 'Add weekly note'
                }
              >
                {weeklyNoteExpanded ? (
                  <X size={15} color={colors.textPrimary} strokeWidth={2.5} />
                ) : savedWeeklyNoteText ? (
                  <Pencil size={13} color={colors.textOnLight} strokeWidth={2.4} />
                ) : (
                  <Plus size={16} color="#FFFFFF" strokeWidth={2.8} />
                )}
              </Pressable>
            </Pressable>

            {/* Compact 1–2 line preview when collapsed and note exists */}
            {!weeklyNoteExpanded && savedWeeklyNoteText.length > 0 ? (
              <Pressable
                onPress={() => setWeeklyNoteExpanded(true)}
                style={[styles.weeklyPreviewBox, { borderTopColor: colors.surfaceElevated }]}
              >
                <Text
                  numberOfLines={2}
                  style={[styles.weeklyPreviewText, { color: colors.textSecondary }]}
                >
                  {savedWeeklyNoteText}
                </Text>
              </Pressable>
            ) : null}

            {/* Expanded Editor (only shown when user taps + / Edit / preview) */}
            {weeklyNoteExpanded ? (
              <View style={[styles.weeklyExpandedBody, { borderTopColor: colors.surfaceElevated }]}>
                <TextInput
                  value={weeklyNoteText}
                  onChangeText={setWeeklyNoteText}
                  placeholder="Write weekly note..."
                  placeholderTextColor={colors.textMuted}
                  multiline
                  textAlignVertical="top"
                  autoFocus
                  style={[
                    styles.weeklyInput,
                    {
                      backgroundColor: '#152015',
                      borderColor: colors.pixelBorder,
                      color: colors.textPrimary,
                    },
                  ]}
                />

                <View style={styles.weeklyFooterRow}>
                  <Pressable
                    onPress={() => {
                      setWeeklyNoteText(savedWeeklyNoteText);
                      setWeeklyNoteExpanded(false);
                    }}
                    hitSlop={8}
                  >
                    <Text
                      style={[
                        styles.syncStatusText,
                        { color: colors.textSecondary, fontFamily: fontPixel },
                      ]}
                    >
                      Cancel
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={handleSaveWeeklyNote}
                    disabled={savingWeeklyNote}
                    style={({ pressed }) => [
                      styles.retroSmallBtn,
                      {
                        backgroundColor: weeklyNoteDirty ? colors.primary : colors.primaryDark,
                        borderColor: colors.pixelBorder,
                        opacity: savingWeeklyNote || pressed ? 0.82 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.retroBtnLabel,
                        { color: colors.primaryText, fontFamily: fontPixel },
                      ]}
                    >
                      {savingWeeklyNote ? 'Saving...' : 'Save'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>

          {/* Quick Habit Check-in Strip */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text
                style={[styles.sectionTitle, { color: colors.surfaceLight, fontFamily: fontPixel }]}
              >
                QUICK HABITS
              </Text>
              <Text
                style={[styles.sectionMeta, { color: colors.accent, fontFamily: fontPixel }]}
              >
                {habits.length > 0
                  ? `${completedHabitIds.size}/${habits.length} DONE`
                  : 'DAILY QUESTS'}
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
                        styles.habitChip,
                        {
                          backgroundColor: done ? colors.primary : colors.surface,
                          borderColor: colors.pixelBorder,
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.miniPixelCheck,
                          {
                            backgroundColor: done ? colors.surfaceLight : colors.surfaceElevated,
                            borderColor: colors.pixelBorder,
                          },
                        ]}
                      >
                        {done ? (
                          <Check size={11} color={colors.textOnLight} strokeWidth={3} />
                        ) : (
                          <HabitIcon name={habit.icon} size={11} color={habit.color} />
                        )}
                      </View>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.habitChipText,
                          {
                            color: done ? '#FFFFFF' : colors.textPrimary,
                            fontFamily: fontPixel,
                          },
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
                  styles.emptyHabitBar,
                  { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                ]}
              >
                <Plus size={15} color={colors.accent} strokeWidth={2.5} />
                <Text
                  style={[
                    styles.emptyHabitText,
                    { color: colors.textSecondary, fontFamily: fontPixel },
                  ]}
                >
                  Tap to add daily habits
                </Text>
              </Pressable>
            )}
          </View>

          {/* Daily To-Do Checklist ("Tasks") */}
          <View
            style={[
              styles.pixelPanel,
              { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <Text
                style={[styles.panelTitle, { color: colors.textPrimary, fontFamily: fontPixel }]}
              >
                DAILY TASKS
              </Text>
              {todos.length > 0 ? (
                <View
                  style={[
                    styles.countBadge,
                    { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
                  ]}
                >
                  <Text
                    style={[
                      styles.countBadgeText,
                      { color: colors.textOnLight, fontFamily: fontPixel },
                    ]}
                  >
                    {completedTodosCount}/{todos.length}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={styles.todoInputRow}>
              <TextInput
                value={newTodoText}
                onChangeText={setNewTodoText}
                placeholder="Add a task for today..."
                placeholderTextColor={colors.textMuted}
                returnKeyType="done"
                onSubmitEditing={handleAddTodo}
                style={[
                  styles.todoInput,
                  {
                    backgroundColor: '#152015',
                    borderColor: colors.pixelBorder,
                    color: colors.textPrimary,
                  },
                ]}
              />
              <Pressable
                onPress={handleAddTodo}
                disabled={!newTodoText.trim()}
                style={[
                  styles.todoAddBtn,
                  {
                    backgroundColor: newTodoText.trim() ? colors.primary : colors.surfaceElevated,
                    borderColor: colors.pixelBorder,
                  },
                ]}
                accessibilityLabel="Add task"
              >
                <Plus
                  size={18}
                  color={newTodoText.trim() ? '#FFFFFF' : colors.textMuted}
                  strokeWidth={2.6}
                />
              </Pressable>
            </View>

            {todos.length > 0 ? (
              <View style={styles.todoList}>
                {todos.map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.todoPixelRow,
                      {
                        backgroundColor: colors.surfaceElevated,
                        borderColor: colors.pixelBorder,
                      },
                    ]}
                  >
                    <Pressable
                      onPress={() => handleToggleTodo(item.id)}
                      style={styles.todoTapArea}
                    >
                      <View
                        style={[
                          styles.pixelCheckbox,
                          {
                            backgroundColor: item.is_completed
                              ? colors.primary
                              : colors.surface,
                            borderColor: colors.pixelBorder,
                          },
                        ]}
                      >
                        {item.is_completed ? (
                          <Check size={13} color="#FFFFFF" strokeWidth={3} />
                        ) : null}
                      </View>
                      <Text
                        style={[
                          styles.todoText,
                          {
                            color: item.is_completed ? colors.textMuted : colors.textPrimary,
                            textDecorationLine: item.is_completed ? 'line-through' : 'none',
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
                      <Trash2 size={15} color={colors.textMuted} />
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : (
              <Text
                style={[styles.emptyHintText, { color: colors.textMuted, fontFamily: fontPixel }]}
              >
                No tasks logged for this date.
              </Text>
            )}
          </View>

          {/* Daily Journal Card — Pixel Cat Perching on Light Title Pill + Dark Editor + Submit */}
          <View style={styles.journalSectionWrap}>
            {/* Pixel Cat Sitting Right on the Journal Edge */}
            <View style={styles.journalCatHeader}>
              <Text
                style={[styles.sectionTitle, { color: colors.surfaceLight, fontFamily: fontPixel }]}
              >
                DAILY JOURNAL
              </Text>
              <View style={styles.catPerchRight}>
                <PixelCat variant="sitting" size={64} />
              </View>
            </View>

            {/* Light #E8ECE8 Pixel-Bordered "Entry Title" Pill */}
            <View
              style={[
                styles.entryTitleBanner,
                { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
              ]}
            >
              <TextInput
                value={entryTitle}
                onChangeText={(text) => {
                  setEntryTitle(text);
                  setEntryJustSaved(false);
                }}
                placeholder="Entry Title"
                placeholderTextColor={colors.textMutedOnLight}
                maxLength={120}
                style={[
                  styles.entryTitleInput,
                  { color: colors.textOnLight, fontFamily: fontPixel },
                ]}
              />
            </View>

            {/* Dark #1E2B1E "Write something..." Text Area + Mood & Photo + Submit */}
            <View
              style={[
                styles.journalEditorBox,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              {/* Compact Mood 1–5 Pixel Strip */}
              <View style={styles.moodStrip}>
                <Text
                  style={[styles.moodStripLabel, { color: colors.textSecondary, fontFamily: fontPixel }]}
                >
                  MOOD
                </Text>
                <View style={styles.moodChipsRow}>
                  {MOOD_OPTIONS.map((option) => {
                    const active = entryMood === option.value;
                    return (
                      <Pressable
                        key={option.value}
                        onPress={() => {
                          setEntryMood(option.value);
                          setEntryJustSaved(false);
                        }}
                        style={[
                          styles.moodChip,
                          {
                            backgroundColor: active ? option.color : colors.surfaceElevated,
                            borderColor: colors.pixelBorder,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.moodChipText,
                            {
                              color: active ? '#111611' : colors.textSecondary,
                              fontFamily: fontPixel,
                            },
                          ]}
                        >
                          {option.value}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Optional Photo Memory */}
              {entryPhotoUri ? (
                <View
                  style={[styles.photoPreviewBox, { borderColor: colors.pixelBorder }]}
                >
                  <Image
                    source={{ uri: entryPhotoUri }}
                    style={styles.journalPhoto}
                    resizeMode="cover"
                  />
                  <Pressable
                    onPress={() => {
                      setEntryPhotoUri(null);
                      setEntryJustSaved(false);
                    }}
                    style={[
                      styles.removePhotoBtn,
                      { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                    ]}
                    accessibilityLabel="Remove photo"
                  >
                    <X size={15} color={colors.textPrimary} />
                  </Pressable>
                </View>
              ) : null}

              {/* Multi-Line Narrative Diary Area */}
              <TextInput
                value={entryContent}
                onChangeText={(text) => {
                  setEntryContent(text);
                  setEntryJustSaved(false);
                }}
                placeholder="Write something..."
                placeholderTextColor={colors.textMuted}
                multiline
                textAlignVertical="top"
                style={[styles.journalTextArea, { color: colors.textPrimary }]}
              />

              {/* Bottom Action Bar: Photo Button + Delete + Retro Submit Button */}
              <View style={[styles.journalActionBar, { borderTopColor: colors.surfaceElevated }]}>
                <View style={styles.journalLeftActions}>
                  <Pressable
                    onPress={handlePickJournalPhoto}
                    style={[
                      styles.iconPixelBtn,
                      { backgroundColor: colors.surfaceElevated, borderColor: colors.pixelBorder },
                    ]}
                    accessibilityLabel="Attach photo memory"
                  >
                    <ImagePlus size={16} color={colors.accent} />
                  </Pressable>

                  {journalEntry ? (
                    <Pressable
                      onPress={handleDeleteJournal}
                      style={[
                        styles.iconPixelBtn,
                        { backgroundColor: colors.dangerSoft, borderColor: colors.pixelBorder },
                      ]}
                      accessibilityLabel="Delete journal entry"
                    >
                      <Trash2 size={15} color={colors.danger} />
                    </Pressable>
                  ) : null}

                  {entryJustSaved ? (
                    <Text
                      style={[
                        styles.savedIndicator,
                        { color: colors.accent, fontFamily: fontPixel },
                      ]}
                    >
                      Saved ✓
                    </Text>
                  ) : null}
                </View>

                <Pressable
                  onPress={handleSubmitJournal}
                  disabled={submittingEntry}
                  style={({ pressed }) => [
                    styles.submitBtn,
                    {
                      backgroundColor: colors.primary,
                      borderColor: colors.pixelBorder,
                      opacity: submittingEntry || pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.submitBtnText,
                      { color: colors.primaryText, fontFamily: fontPixel },
                    ]}
                  >
                    {submittingEntry ? 'Saving...' : 'Submit'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    gap: 10,
  },
  brandCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  brandKicker: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.8,
    marginBottom: 2,
  },
  dateTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  todayBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  todayBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  calendarToggleBtn: {
    width: 36,
    height: 36,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pixelPanel: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: 14,
  },
  calendarPanel: {
    padding: 10,
    paddingBottom: 12,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 18,
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendPixel: {
    width: 7,
    height: 7,
    borderRadius: 1,
  },
  legendText: {
    fontSize: 10,
    fontWeight: '700',
  },
  weeklyCompactCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  weeklyCompactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  weeklyTitleCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  weeklyTitleTextWrap: {
    flex: 1,
  },
  panelTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  weekRangeCompact: {
    fontSize: 10,
    marginTop: 2,
  },
  weeklyActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weeklyPreviewBox: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  weeklyPreviewText: {
    fontSize: 13,
    lineHeight: 19,
  },
  weeklyExpandedBody: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  weeklyInput: {
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    lineHeight: 20,
    minHeight: 78,
    marginBottom: 10,
  },
  weeklyFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  syncStatusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  retroSmallBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  retroBtnLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionBlock: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  sectionMeta: {
    fontSize: 11,
    fontWeight: '700',
  },
  habitsStripContent: {
    gap: 8,
    paddingRight: 8,
  },
  habitChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    maxWidth: 190,
  },
  miniPixelCheck: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyHabitBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  emptyHabitText: {
    fontSize: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 2,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  todoInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  todoInput: {
    flex: 1,
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
  },
  todoAddBtn: {
    width: 40,
    height: 40,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todoList: {
    gap: 8,
  },
  todoPixelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  todoTapArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 8,
  },
  pixelCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todoText: {
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
  todoDeleteBtn: {
    padding: 4,
  },
  emptyHintText: {
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 8,
  },
  journalSectionWrap: {
    marginTop: 2,
  },
  journalCatHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: -4,
    zIndex: 2,
  },
  catPerchRight: {
    marginRight: 10,
  },
  entryTitleBanner: {
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
  },
  entryTitleInput: {
    fontSize: 16,
    fontWeight: '700',
    paddingVertical: 2,
  },
  journalEditorBox: {
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 5,
    padding: 14,
    gap: 12,
  },
  moodStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  moodStripLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  moodChipsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  moodChip: {
    width: 34,
    height: 30,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  photoPreviewBox: {
    borderRadius: 6,
    borderWidth: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  journalPhoto: {
    width: '100%',
    height: 180,
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  journalTextArea: {
    fontSize: 15,
    lineHeight: 24,
    minHeight: 160,
  },
  journalActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
  },
  journalLeftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconPixelBtn: {
    width: 36,
    height: 36,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedIndicator: {
    fontSize: 11,
    fontWeight: '700',
  },
  submitBtn: {
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
});
