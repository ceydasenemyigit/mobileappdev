import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  LayoutAnimation,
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
  BookOpen,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ImagePlus,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react-native';

import { CompanionPickerModal } from '@/components/CompanionPickerModal';
import { HabitIcon } from '@/components/HabitIcon';
import { useAppLock } from '@/components/LockScreen';
import { PixelCompanion, PixelLeaf } from '@/components/PixelArt';
import { PixelPartyHat } from '@/components/PixelPartyHat';
import { useCompanion } from '@/context/CompanionContext';
import {
  createTodo,
  createWeeklyNote,
  deleteJournalEntry,
  deleteTodo,
  deleteWeeklyNote,
  formatDisplayDate,
  getBirthdays,
  getCalendarSummariesForMonth,
  getHabitLogsByDate,
  getHabits,
  getIsoWeekKey,
  getIsoWeekRangeLabel,
  getJournalEntryByDate,
  getTodayDateString,
  getTodosByDate,
  getWeeklyNotesByWeek,
  toggleHabitLog,
  toggleTodo,
  toggleWeeklyNote,
  updateWeeklyNote,
  upsertJournalEntry,
} from '@/db/database';
import { useAppTheme } from '@/theme';
import {
  MOOD_OPTIONS,
  type Birthday,
  type CalendarDaySummary,
  type DateString,
  type Habit,
  type JournalEntry,
  type MoodRating,
  type TodoItem,
  type WeeklyNoteItem,
} from '@/types';

function parseYearMonth(dateStr: DateString): { year: number; month: number } {
  const [year, month] = dateStr.split('-').map(Number);
  return { year, month };
}

function getMonthDayKey(month: number, day: number): string {
  return `${month}-${day}`;
}

export default function HomeScreen() {
  const { colors, fontPixel, themeId } = useAppTheme();
  const { avatar } = useCompanion();
  const { suppressNextLock } = useAppLock();
  const today = useMemo(() => getTodayDateString(), []);

  const [selectedDate, setSelectedDate] = useState<DateString>(today);
  const [visibleMonth, setVisibleMonth] = useState(() => parseYearMonth(today));
  const [calendarExpanded, setCalendarExpanded] = useState(true);
  const [companionPickerVisible, setCompanionPickerVisible] = useState(false);

  const [monthSummaries, setMonthSummaries] = useState<Record<DateString, CalendarDaySummary>>({});
  const [birthdays, setBirthdays] = useState<Birthday[]>([]);

  // Multi-item Weekly Notes (collapsed by default)
  const currentWeekKey = useMemo(() => getIsoWeekKey(selectedDate), [selectedDate]);
  const currentWeekNumber = useMemo(
    () => Number(currentWeekKey.split('-W')[1] ?? 1),
    [currentWeekKey]
  );
  const currentWeekRange = useMemo(() => getIsoWeekRangeLabel(selectedDate), [selectedDate]);
  const [weeklyNotes, setWeeklyNotes] = useState<WeeklyNoteItem[]>([]);
  const [weeklyExpanded, setWeeklyExpanded] = useState(false);
  const [weeklyAdding, setWeeklyAdding] = useState(false);
  const [newWeeklyNoteText, setNewWeeklyNoteText] = useState('');
  const [editingWeeklyId, setEditingWeeklyId] = useState<number | null>(null);
  const [editingWeeklyText, setEditingWeeklyText] = useState('');

  // Quick Habits
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completedHabitIds, setCompletedHabitIds] = useState<Set<number>>(new Set());

  // Compact Expandable Daily Tasks (collapsed by default)
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [tasksExpanded, setTasksExpanded] = useState(false);
  const [tasksAdding, setTasksAdding] = useState(false);
  const [newTodoText, setNewTodoText] = useState('');

  // Inline Pixel Forest Journal Card (expanded by default, collapsible anytime)
  const [isJournalExpanded, setIsJournalExpanded] = useState(true);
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
    const [entry, dayTodos, activeHabits, dayHabitLogs, weekItems, allBirthdays] =
      await Promise.all([
        getJournalEntryByDate(date),
        getTodosByDate(date),
        getHabits(false),
        getHabitLogsByDate(date),
        getWeeklyNotesByWeek(weekKey),
        getBirthdays(),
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
    setWeeklyNotes(weekItems);
    setEditingWeeklyId(null);
    setBirthdays(allBirthdays);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSelectedDateData(selectedDate);
      loadMonthData(visibleMonth.year, visibleMonth.month);
    }, [loadMonthData, loadSelectedDateData, selectedDate, visibleMonth.month, visibleMonth.year])
  );

  // Map birthdays by "M-D" so they recur across every year automatically
  const birthdaysByMonthDay = useMemo(() => {
    const map = new Map<string, Birthday[]>();
    for (const b of birthdays) {
      const key = getMonthDayKey(b.birth_month, b.birth_day);
      const list = map.get(key);
      if (list) {
        list.push(b);
      } else {
        map.set(key, [b]);
      }
    }
    return map;
  }, [birthdays]);

  const selectedDateBirthdays = useMemo(() => {
    const [, month, day] = selectedDate.split('-').map(Number);
    return birthdaysByMonthDay.get(getMonthDayKey(month, day)) ?? [];
  }, [birthdaysByMonthDay, selectedDate]);

  const birthdayBannerTitle = useMemo(() => {
    if (selectedDateBirthdays.length === 0) {
      return null;
    }
    if (selectedDateBirthdays.length === 1) {
      return `${selectedDateBirthdays[0].person_name.toUpperCase()}'S BIRTHDAY`;
    }
    const names = selectedDateBirthdays
      .map((b) => b.person_name.toUpperCase())
      .join(' & ');
    return `${names}'S BIRTHDAY`;
  }, [selectedDateBirthdays]);

  const handleSelectDateString = useCallback(
    (dateString: DateString) => {
      setSelectedDate(dateString);
      loadSelectedDateData(dateString);
    },
    [loadSelectedDateData]
  );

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

  // Multi-item Weekly Notes handlers
  const handleAddWeeklyNote = async () => {
    const trimmed = newWeeklyNoteText.trim();
    if (!trimmed) {
      return;
    }
    setNewWeeklyNoteText('');
    await createWeeklyNote(currentWeekKey, trimmed);
    const updated = await getWeeklyNotesByWeek(currentWeekKey);
    setWeeklyNotes(updated);
    setWeeklyAdding(false);
    setWeeklyExpanded(true);
  };

  const handleToggleWeeklyNote = async (id: number) => {
    await toggleWeeklyNote(id);
    const updated = await getWeeklyNotesByWeek(currentWeekKey);
    setWeeklyNotes(updated);
  };

  const handleSaveEditWeeklyNote = async () => {
    if (editingWeeklyId === null || !editingWeeklyText.trim()) {
      setEditingWeeklyId(null);
      return;
    }
    await updateWeeklyNote(editingWeeklyId, editingWeeklyText);
    const updated = await getWeeklyNotesByWeek(currentWeekKey);
    setWeeklyNotes(updated);
    setEditingWeeklyId(null);
    setEditingWeeklyText('');
  };

  const handleDeleteWeeklyNote = async (id: number) => {
    setWeeklyNotes((prev) => prev.filter((item) => item.id !== id));
    await deleteWeeklyNote(id);
  };

  // Quick Habit handlers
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

  // Daily Tasks handlers
  const handleAddTodo = async () => {
    const trimmed = newTodoText.trim();
    if (!trimmed) {
      return;
    }
    setNewTodoText('');
    await createTodo({ date: selectedDate, text: trimmed });
    const updated = await getTodosByDate(selectedDate);
    setTodos(updated);
    setTasksAdding(false);
    setTasksExpanded(true);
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

  // Journal handlers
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

  const calendarTheme = useMemo(
    () => ({
      backgroundColor: colors.surface,
      calendarBackground: colors.surface,
      textSectionTitleColor: colors.textSecondary,
      arrowColor: colors.accent,
      monthTextColor: colors.surfaceLight,
      textMonthFontFamily: fontPixel,
      textDayHeaderFontFamily: fontPixel,
      textMonthFontWeight: '700' as const,
      textDayHeaderFontWeight: '700' as const,
      textMonthFontSize: 15,
      textDayHeaderFontSize: 11,
      'stylesheet.calendar.main': {
        container: {
          paddingLeft: 5,
          paddingRight: 5,
          backgroundColor: colors.surface,
          overflow: 'visible',
        },
        week: {
          marginTop: 7,
          marginBottom: 4,
          flexDirection: 'row',
          justifyContent: 'space-around',
          overflow: 'visible',
        },
        dayContainer: {
          flex: 1,
          alignItems: 'center',
          overflow: 'visible',
        },
        monthView: {
          backgroundColor: colors.surface,
          overflow: 'visible',
        },
      },
    }),
    [colors, fontPixel]
  );

  const completedTodosCount = todos.filter((t) => t.is_completed).length;
  const isViewingToday = selectedDate === today;

  const hasUnsavedJournalChanges = useMemo(() => {
    const savedTitle = journalEntry?.title ?? '';
    const savedContent = journalEntry?.content ?? '';
    const savedMood = journalEntry?.mood ?? 4;
    const savedPhoto = journalEntry?.photo_uri ?? null;
    if (!journalEntry) {
      return Boolean(entryTitle.trim() || entryContent.trim() || entryPhotoUri);
    }
    return (
      entryTitle !== savedTitle ||
      entryContent !== savedContent ||
      entryMood !== savedMood ||
      entryPhotoUri !== savedPhoto
    );
  }, [entryContent, entryMood, entryPhotoUri, entryTitle, journalEntry]);

  const journalStatusLabel = hasUnsavedJournalChanges
    ? 'Draft'
    : journalEntry
      ? 'Saved'
      : 'Empty';

  const journalPreviewText = useMemo(() => {
    const title = entryTitle.trim();
    if (title) {
      return title;
    }
    const content = entryContent.trim().replace(/\s+/g, ' ');
    if (content) {
      return content;
    }
    return null;
  }, [entryContent, entryTitle]);

  const handleToggleJournal = useCallback(() => {
    if (Platform.OS !== 'web') {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    }
    setIsJournalExpanded((prev) => !prev);
  }, []);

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
          {/* Top Pixel Header — Tappable Companion Avatar Badge + Date / Birthday Banner */}
          <View style={styles.topHeader}>
            <View style={styles.brandCluster}>
              <Pressable
                onPress={() => setCompanionPickerVisible(true)}
                hitSlop={6}
                accessibilityLabel="Change pixel companion avatar"
              >
                <PixelCompanion avatar={avatar} variant="badge" size={42} />
              </Pressable>

              <View style={styles.headerTextWrap}>
                <Text
                  style={[
                    styles.brandKicker,
                    { color: colors.textMutedOnBackground, fontFamily: fontPixel },
                  ]}
                >
                  DAILYDIARY
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.dateTitle,
                    { color: colors.textOnBackground, fontFamily: fontPixel },
                  ]}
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
                    style={[
                      styles.todayBtnText,
                      { color: colors.textOnLight, fontFamily: fontPixel },
                    ]}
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

          {/* Prominent UPPERCASE Birthday Header Banner when selected date matches a Birthday */}
          {birthdayBannerTitle ? (
            <View
              style={[
                styles.birthdayBanner,
                { backgroundColor: colors.accentGold, borderColor: colors.pixelBorder },
              ]}
            >
              <PixelPartyHat size={22} />
              <Text
                numberOfLines={2}
                style={[
                  styles.birthdayBannerText,
                  { color: colors.textOnLight, fontFamily: fontPixel },
                ]}
              >
                {birthdayBannerTitle}
              </Text>
              <PixelPartyHat size={22} />
            </View>
          ) : null}

          {/* Interactive Monthly Calendar with Recurring Birthday Party Hats */}
          {calendarExpanded ? (
            <View
              style={[
                styles.pixelPanel,
                styles.calendarPanel,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <Calendar
                key={`pixel-calendar-${themeId}`}
                style={styles.calendarView}
                current={selectedDate}
                firstDay={1}
                onMonthChange={handleMonthChange}
                theme={calendarTheme}
                enableSwipeMonths
                dayComponent={({ date, state }) => {
                  if (!date) {
                    return <View style={styles.calDayCell} />;
                  }
                  const dateStr = date.dateString;
                  const isSelected = dateStr === selectedDate;
                  const isTodayCell = dateStr === today;
                  const isDisabled = state === 'disabled';
                  const hasBirthday = birthdaysByMonthDay.has(
                    getMonthDayKey(date.month, date.day)
                  );
                  const summary = monthSummaries[dateStr];

                  return (
                    <Pressable
                      onPress={() => handleSelectDateString(dateStr)}
                      style={[
                        styles.calDayCell,
                        hasBirthday && styles.calDayCellBirthday,
                        isSelected && {
                          backgroundColor: colors.primary,
                          borderColor: colors.pixelBorder,
                          borderWidth: 2,
                        },
                        !isSelected &&
                          isTodayCell && {
                            borderColor: colors.accentGold,
                            borderWidth: 1.5,
                          },
                      ]}
                    >
                      <View style={styles.calNumAnchor}>
                        <Text
                          style={[
                            styles.calDayNum,
                            {
                              fontFamily: fontPixel,
                              color: isSelected
                                ? colors.primaryText
                                : isDisabled
                                  ? colors.textDisabled
                                  : isTodayCell
                                    ? colors.accentGold
                                    : colors.textPrimary,
                            },
                          ]}
                        >
                          {date.day}
                        </Text>

                        {hasBirthday ? (
                          <View pointerEvents="none" style={styles.calWornHat}>
                            <PixelPartyHat width={14} height={15} />
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.calDotsRow}>
                        {summary?.hasJournal ? (
                          <View
                            style={[styles.calDot, { backgroundColor: colors.surfaceLight }]}
                          />
                        ) : null}
                        {(summary?.completedHabitCount ?? 0) > 0 ? (
                          <View style={[styles.calDot, { backgroundColor: colors.accent }]} />
                        ) : null}
                        {(summary?.todoCount ?? 0) > 0 ? (
                          <View
                            style={[styles.calDot, { backgroundColor: colors.accentGold }]}
                          />
                        ) : null}
                      </View>
                    </Pressable>
                  );
                }}
              />

              <View style={[styles.legendRow, { borderTopColor: colors.surfaceElevated }]}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendPixel, { backgroundColor: colors.surfaceLight }]} />
                  <Text
                    style={[
                      styles.legendText,
                      { color: colors.textSecondary, fontFamily: fontPixel },
                    ]}
                  >
                    Diary
                  </Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendPixel, { backgroundColor: colors.accent }]} />
                  <Text
                    style={[
                      styles.legendText,
                      { color: colors.textSecondary, fontFamily: fontPixel },
                    ]}
                  >
                    Habits
                  </Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendPixel, { backgroundColor: colors.accentGold }]} />
                  <Text
                    style={[
                      styles.legendText,
                      { color: colors.textSecondary, fontFamily: fontPixel },
                    ]}
                  >
                    Tasks
                  </Text>
                </View>
                <View style={styles.legendItem}>
                  <PixelPartyHat size={11} />
                  <Text
                    style={[
                      styles.legendText,
                      { color: colors.textSecondary, fontFamily: fontPixel },
                    ]}
                  >
                    B-Day
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          {/* COMPACT, MULTI-ITEM & EXPANDABLE: Weekly Notes (Collapsed by Default) */}
          <View
            style={[
              styles.compactSectionCard,
              { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
            ]}
          >
            <View style={styles.compactBarHeader}>
              <Pressable
                onPress={() => {
                  const next = !weeklyExpanded;
                  setWeeklyExpanded(next);
                  if (!next) {
                    setWeeklyAdding(false);
                    setEditingWeeklyId(null);
                  }
                }}
                style={styles.compactTitleTap}
              >
                <PixelLeaf size={16} />
                <View style={styles.compactTitleTextWrap}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.panelTitle,
                      { color: colors.textPrimary, fontFamily: fontPixel },
                    ]}
                  >
                    Weekly Notes (W{currentWeekNumber})
                  </Text>
                  <Text
                    style={[
                      styles.compactSubtitle,
                      { color: colors.textMuted, fontFamily: fontPixel },
                    ]}
                  >
                    {currentWeekRange}
                  </Text>
                </View>
              </Pressable>

              <View style={styles.compactRightCluster}>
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
                    {weeklyNotes.length}
                  </Text>
                </View>

                <Pressable
                  onPress={() => {
                    if (weeklyAdding) {
                      setWeeklyAdding(false);
                    } else {
                      setWeeklyExpanded(true);
                      setWeeklyAdding(true);
                    }
                  }}
                  hitSlop={6}
                  style={[
                    styles.compactPlusBtn,
                    {
                      backgroundColor: weeklyAdding ? colors.surfaceElevated : colors.primary,
                      borderColor: colors.pixelBorder,
                    },
                  ]}
                  accessibilityLabel="Add weekly note"
                >
                  {weeklyAdding ? (
                    <X size={15} color={colors.textPrimary} strokeWidth={2.6} />
                  ) : (
                    <Plus size={16} color={colors.primaryText} strokeWidth={2.8} />
                  )}
                </Pressable>
              </View>
            </View>

            {weeklyExpanded ? (
              <View style={[styles.compactBody, { borderTopColor: colors.surfaceElevated }]}>
                {weeklyAdding ? (
                  <View style={styles.inlineAddRow}>
                    <TextInput
                      value={newWeeklyNoteText}
                      onChangeText={setNewWeeklyNoteText}
                      placeholder="Add a note for this week..."
                      placeholderTextColor={colors.textMuted}
                      returnKeyType="done"
                      onSubmitEditing={handleAddWeeklyNote}
                      autoFocus
                      style={[
                        styles.inlineInput,
                        {
                          backgroundColor: colors.surfaceInput,
                          borderColor: colors.pixelBorder,
                          color: colors.textPrimary,
                        },
                      ]}
                    />
                    <Pressable
                      onPress={handleAddWeeklyNote}
                      disabled={!newWeeklyNoteText.trim()}
                      style={[
                        styles.inlineSubmitBtn,
                        {
                          backgroundColor: newWeeklyNoteText.trim()
                            ? colors.primary
                            : colors.surfaceElevated,
                          borderColor: colors.pixelBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.inlineSubmitText,
                          {
                            color: newWeeklyNoteText.trim()
                              ? colors.primaryText
                              : colors.textSecondary,
                            fontFamily: fontPixel,
                          },
                        ]}
                      >
                        Add
                      </Text>
                    </Pressable>
                  </View>
                ) : null}

                {weeklyNotes.length > 0 ? (
                  <View style={styles.itemList}>
                    {weeklyNotes.map((note) => {
                      const isEditing = editingWeeklyId === note.id;
                      return (
                        <View
                          key={note.id}
                          style={[
                            styles.itemPixelRow,
                            {
                              backgroundColor: colors.surfaceElevated,
                              borderColor: colors.pixelBorder,
                            },
                          ]}
                        >
                          {isEditing ? (
                            <View style={styles.editInlineRow}>
                              <TextInput
                                value={editingWeeklyText}
                                onChangeText={setEditingWeeklyText}
                                onSubmitEditing={handleSaveEditWeeklyNote}
                                autoFocus
                                style={[
                                  styles.editInlineInput,
                                  {
                                    backgroundColor: colors.surfaceInput,
                                    borderColor: colors.pixelBorder,
                                    color: colors.textPrimary,
                                  },
                                ]}
                              />
                              <Pressable
                                onPress={handleSaveEditWeeklyNote}
                                style={[
                                  styles.editSaveMiniBtn,
                                  {
                                    backgroundColor: colors.primary,
                                    borderColor: colors.pixelBorder,
                                  },
                                ]}
                              >
                                <Check size={14} color={colors.primaryText} strokeWidth={2.8} />
                              </Pressable>
                              <Pressable
                                onPress={() => setEditingWeeklyId(null)}
                                style={[
                                  styles.editSaveMiniBtn,
                                  {
                                    backgroundColor: colors.surface,
                                    borderColor: colors.pixelBorder,
                                  },
                                ]}
                              >
                                <X size={14} color={colors.textSecondary} />
                              </Pressable>
                            </View>
                          ) : (
                            <>
                              <Pressable
                                onPress={() => handleToggleWeeklyNote(note.id)}
                                style={styles.itemTapArea}
                              >
                                <View
                                  style={[
                                    styles.pixelCheckbox,
                                    {
                                      backgroundColor: note.is_done
                                        ? colors.primary
                                        : colors.surface,
                                      borderColor: colors.pixelBorder,
                                    },
                                  ]}
                                >
                                  {note.is_done ? (
                                    <Check size={13} color={colors.primaryText} strokeWidth={3} />
                                  ) : null}
                                </View>
                                <Text
                                  style={[
                                    styles.itemText,
                                    {
                                      color: note.is_done ? colors.textMuted : colors.textPrimary,
                                      textDecorationLine: note.is_done ? 'line-through' : 'none',
                                    },
                                  ]}
                                >
                                  {note.content}
                                </Text>
                              </Pressable>

                              <View style={styles.itemActions}>
                                <Pressable
                                  onPress={() => {
                                    setEditingWeeklyId(note.id);
                                    setEditingWeeklyText(note.content);
                                  }}
                                  hitSlop={8}
                                  style={styles.itemIconBtn}
                                  accessibilityLabel="Edit weekly note"
                                >
                                  <Pencil size={13} color={colors.textSecondary} />
                                </Pressable>
                                <Pressable
                                  onPress={() => handleDeleteWeeklyNote(note.id)}
                                  hitSlop={8}
                                  style={styles.itemIconBtn}
                                  accessibilityLabel="Delete weekly note"
                                >
                                  <Trash2 size={14} color={colors.textMuted} />
                                </Pressable>
                              </View>
                            </>
                          )}
                        </View>
                      );
                    })}
                  </View>
                ) : !weeklyAdding ? (
                  <Text
                    style={[
                      styles.emptyHintText,
                      { color: colors.textMuted, fontFamily: fontPixel },
                    ]}
                  >
                    No weekly notes yet. Tap + to add one.
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>

          {/* COMPACT, MULTI-ITEM & EXPANDABLE: Daily Tasks (Same Pattern, Collapsed by Default) */}
          <View
            style={[
              styles.compactSectionCard,
              { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
            ]}
          >
            <View style={styles.compactBarHeader}>
              <Pressable
                onPress={() => {
                  const next = !tasksExpanded;
                  setTasksExpanded(next);
                  if (!next) {
                    setTasksAdding(false);
                  }
                }}
                style={styles.compactTitleTap}
              >
                <CheckSquare size={16} color={colors.accentGold} strokeWidth={2.2} />
                <View style={styles.compactTitleTextWrap}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.panelTitle,
                      { color: colors.textPrimary, fontFamily: fontPixel },
                    ]}
                  >
                    Daily Tasks
                  </Text>
                  <Text
                    style={[
                      styles.compactSubtitle,
                      { color: colors.textMuted, fontFamily: fontPixel },
                    ]}
                  >
                    {todos.length > 0
                      ? `${completedTodosCount}/${todos.length} completed`
                      : 'Tap + to add tasks'}
                  </Text>
                </View>
              </Pressable>

              <View style={styles.compactRightCluster}>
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
                    {todos.length}
                  </Text>
                </View>

                <Pressable
                  onPress={() => {
                    if (tasksAdding) {
                      setTasksAdding(false);
                    } else {
                      setTasksExpanded(true);
                      setTasksAdding(true);
                    }
                  }}
                  hitSlop={6}
                  style={[
                    styles.compactPlusBtn,
                    {
                      backgroundColor: tasksAdding ? colors.surfaceElevated : colors.primary,
                      borderColor: colors.pixelBorder,
                    },
                  ]}
                  accessibilityLabel="Add daily task"
                >
                  {tasksAdding ? (
                    <X size={15} color={colors.textPrimary} strokeWidth={2.6} />
                  ) : (
                    <Plus size={16} color={colors.primaryText} strokeWidth={2.8} />
                  )}
                </Pressable>
              </View>
            </View>

            {tasksExpanded ? (
              <View style={[styles.compactBody, { borderTopColor: colors.surfaceElevated }]}>
                {tasksAdding ? (
                  <View style={styles.inlineAddRow}>
                    <TextInput
                      value={newTodoText}
                      onChangeText={setNewTodoText}
                      placeholder="Add a task for today..."
                      placeholderTextColor={colors.textMuted}
                      returnKeyType="done"
                      onSubmitEditing={handleAddTodo}
                      autoFocus
                      style={[
                        styles.inlineInput,
                        {
                          backgroundColor: colors.surfaceInput,
                          borderColor: colors.pixelBorder,
                          color: colors.textPrimary,
                        },
                      ]}
                    />
                    <Pressable
                      onPress={handleAddTodo}
                      disabled={!newTodoText.trim()}
                      style={[
                        styles.inlineSubmitBtn,
                        {
                          backgroundColor: newTodoText.trim()
                            ? colors.primary
                            : colors.surfaceElevated,
                          borderColor: colors.pixelBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.inlineSubmitText,
                          {
                            color: newTodoText.trim() ? colors.primaryText : colors.textSecondary,
                            fontFamily: fontPixel,
                          },
                        ]}
                      >
                        Add
                      </Text>
                    </Pressable>
                  </View>
                ) : null}

                {todos.length > 0 ? (
                  <View style={styles.itemList}>
                    {todos.map((item) => (
                      <View
                        key={item.id}
                        style={[
                          styles.itemPixelRow,
                          {
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.pixelBorder,
                          },
                        ]}
                      >
                        <Pressable
                          onPress={() => handleToggleTodo(item.id)}
                          style={styles.itemTapArea}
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
                              <Check size={13} color={colors.primaryText} strokeWidth={3} />
                            ) : null}
                          </View>
                          <Text
                            style={[
                              styles.itemText,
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
                          style={styles.itemIconBtn}
                          accessibilityLabel="Delete task"
                        >
                          <Trash2 size={14} color={colors.textMuted} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                ) : !tasksAdding ? (
                  <Text
                    style={[
                      styles.emptyHintText,
                      { color: colors.textMuted, fontFamily: fontPixel },
                    ]}
                  >
                    No tasks for this date. Tap + to add one.
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>

          {/* Quick Habit Check-in Strip */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.textOnBackground, fontFamily: fontPixel },
                ]}
              >
                QUICK HABITS
              </Text>
              <Text
                style={[
                  styles.sectionMeta,
                  { color: colors.textMutedOnBackground, fontFamily: fontPixel },
                ]}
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
                            color: done ? colors.primaryText : colors.textPrimary,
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

          {/* Daily Journal Card — Collapsible with Pixel Companion Sitting on Top */}
          <View style={styles.journalSectionWrap}>
            <View style={styles.journalCatHeader}>
              <Pressable
                onPress={() => setCompanionPickerVisible(true)}
                style={styles.catPerchRight}
                accessibilityLabel="Tap to change pixel companion"
              >
                <PixelCompanion avatar={avatar} variant="sitting" size={64} />
              </Pressable>
            </View>

            <Pressable
              onPress={handleToggleJournal}
              style={[
                styles.journalHeaderBar,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.pixelBorder,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ expanded: isJournalExpanded }}
              accessibilityLabel={
                isJournalExpanded ? 'Collapse Daily Journal' : 'Expand Daily Journal'
              }
            >
              <View style={styles.journalHeaderLeft}>
                <BookOpen size={16} color={colors.accent} />
                <View style={styles.journalHeaderTextWrap}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.panelTitle,
                      { color: colors.textPrimary, fontFamily: fontPixel },
                    ]}
                  >
                    Daily Journal
                  </Text>
                  {!isJournalExpanded && journalPreviewText ? (
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.journalPreviewLine,
                        { color: colors.textSecondary, fontFamily: fontPixel },
                      ]}
                    >
                      {journalPreviewText}
                    </Text>
                  ) : null}
                </View>
              </View>

              <View style={styles.journalHeaderRight}>
                <View
                  style={[
                    styles.journalStatusBadge,
                    {
                      backgroundColor: hasUnsavedJournalChanges
                        ? colors.accentGold
                        : journalEntry
                          ? colors.surfaceLight
                          : colors.surfaceElevated,
                      borderColor: colors.pixelBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.journalStatusText,
                      {
                        color:
                          hasUnsavedJournalChanges || journalEntry
                            ? colors.textOnLight
                            : colors.textSecondary,
                        fontFamily: fontPixel,
                      },
                    ]}
                  >
                    {journalStatusLabel}
                  </Text>
                </View>

                <View
                  style={[
                    styles.journalChevronBox,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.pixelBorder,
                    },
                  ]}
                >
                  {isJournalExpanded ? (
                    <ChevronDown size={15} color={colors.surfaceLight} strokeWidth={2.6} />
                  ) : (
                    <ChevronRight size={15} color={colors.surfaceLight} strokeWidth={2.6} />
                  )}
                </View>
              </View>
            </Pressable>

            {isJournalExpanded ? (
              <View style={styles.journalCollapsibleBody}>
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

                <View
                  style={[
                    styles.journalEditorBox,
                    { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                  ]}
                >
                  <View style={styles.moodStrip}>
                    <Text
                      style={[
                        styles.moodStripLabel,
                        { color: colors.textSecondary, fontFamily: fontPixel },
                      ]}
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

                  {entryPhotoUri ? (
                    <View style={[styles.photoPreviewBox, { borderColor: colors.pixelBorder }]}>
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

                  <View
                    style={[styles.journalActionBar, { borderTopColor: colors.surfaceElevated }]}
                  >
                    <View style={styles.journalLeftActions}>
                      <Pressable
                        onPress={handlePickJournalPhoto}
                        style={[
                          styles.iconPixelBtn,
                          {
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.pixelBorder,
                          },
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
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <CompanionPickerModal
        visible={companionPickerVisible}
        onClose={() => setCompanionPickerVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 38,
    gap: 14,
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
  headerTextWrap: { flex: 1 },
  brandKicker: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.8,
    marginBottom: 2,
  },
  dateTitle: { fontSize: 16, fontWeight: '700' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  todayBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  todayBtnText: { fontSize: 11, fontWeight: '700' },
  calendarToggleBtn: {
    width: 36,
    height: 36,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  birthdayBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 5,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  birthdayBannerText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1,
    textAlign: 'center',
    flexShrink: 1,
  },
  pixelPanel: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: 14,
  },
  calendarPanel: { padding: 10, paddingBottom: 12, overflow: 'visible' },
  calendarView: { overflow: 'visible' },
  calDayCell: {
    width: 38,
    height: 44,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'visible',
    paddingTop: 6,
  },
  calDayCellBirthday: {
    zIndex: 4,
  },
  calNumAnchor: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    paddingHorizontal: 2,
    paddingTop: 1,
  },
  calWornHat: {
    position: 'absolute',
    top: -13,
    right: -6,
    transform: [{ rotate: '22deg' }],
    zIndex: 6,
  },
  calDayNum: { fontSize: 13, lineHeight: 16, fontWeight: '700' },
  calDotsRow: {
    flexDirection: 'row',
    gap: 2,
    height: 5,
    marginTop: 2,
    alignItems: 'center',
  },
  calDot: { width: 4, height: 4, borderRadius: 1 },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 14,
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    flexWrap: 'wrap',
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendPixel: { width: 7, height: 7, borderRadius: 1 },
  legendText: { fontSize: 10, fontWeight: '700' },
  compactSectionCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  compactBarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  compactTitleTap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  compactTitleTextWrap: { flex: 1 },
  panelTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6 },
  compactSubtitle: { fontSize: 10, marginTop: 2 },
  compactRightCluster: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  countBadge: {
    minWidth: 26,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
  },
  countBadgeText: { fontSize: 11, fontWeight: '700' },
  compactPlusBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactBody: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  inlineAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inlineInput: {
    flex: 1,
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 11,
    paddingVertical: 8,
    fontSize: 14,
  },
  inlineSubmitBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  inlineSubmitText: { fontSize: 12, fontWeight: '700' },
  itemList: { gap: 7 },
  itemPixelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  itemTapArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 6,
  },
  pixelCheckbox: {
    width: 21,
    height: 21,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: { fontSize: 14, lineHeight: 20, flex: 1 },
  itemActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemIconBtn: { padding: 4 },
  editInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  editInlineInput: {
    flex: 1,
    borderRadius: 5,
    borderWidth: 2,
    paddingHorizontal: 9,
    paddingVertical: 6,
    fontSize: 13,
  },
  editSaveMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 5,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyHintText: { fontSize: 11, textAlign: 'center', paddingVertical: 6 },
  sectionBlock: { gap: 8 },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: { fontSize: 13, fontWeight: '700', letterSpacing: 1.2 },
  sectionMeta: { fontSize: 11, fontWeight: '700' },
  habitsStripContent: { gap: 8, paddingRight: 8 },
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
  habitChipText: { fontSize: 12, fontWeight: '700' },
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
  emptyHabitText: { fontSize: 12 },
  journalSectionWrap: { marginTop: 2 },
  journalCatHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    paddingHorizontal: 4,
    marginBottom: -4,
    zIndex: 2,
  },
  catPerchRight: { marginRight: 10 },
  journalHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  journalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  journalHeaderTextWrap: { flex: 1 },
  journalPreviewLine: {
    fontSize: 10,
    marginTop: 2,
  },
  journalHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  journalStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  journalStatusText: { fontSize: 10, fontWeight: '700' },
  journalChevronBox: {
    width: 30,
    height: 30,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  journalCollapsibleBody: {
    marginTop: 8,
  },
  entryTitleBanner: {
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
  },
  entryTitleInput: { fontSize: 16, fontWeight: '700', paddingVertical: 2 },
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
  moodStripLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  moodChipsRow: { flexDirection: 'row', gap: 6 },
  moodChip: {
    width: 34,
    height: 30,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodChipText: { fontSize: 12, fontWeight: '700' },
  photoPreviewBox: {
    borderRadius: 6,
    borderWidth: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  journalPhoto: { width: '100%', height: 180 },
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
  journalTextArea: { fontSize: 15, lineHeight: 24, minHeight: 160 },
  journalActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
  },
  journalLeftActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconPixelBtn: {
    width: 36,
    height: 36,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedIndicator: { fontSize: 11, fontWeight: '700' },
  submitBtn: {
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  submitBtnText: { fontSize: 14, fontWeight: '700', letterSpacing: 0.6 },
});
