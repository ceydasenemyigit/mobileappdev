import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import {
  Award,
  CalendarDays,
  Check,
  Flame,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react-native';

import { HabitDetailModal } from '@/components/HabitDetailModal';
import { HabitEditorModal } from '@/components/HabitEditorModal';
import { HabitIcon } from '@/components/HabitIcon';
import {
  addDaysToDateString,
  createHabit,
  deleteHabit,
  getHabitsWithStats,
  getTodayDateString,
  toggleHabitLog,
  updateHabit,
} from '@/db/database';
import { useAppTheme } from '@/theme';
import type { CreateHabitInput, DateString, Habit, HabitWithStats } from '@/types';

const SUGGESTED_HABITS = [
  { name: 'Read 20 min', icon: 'Book', color: '#6B4E3D' },
  { name: 'Hydrate', icon: 'Droplets', color: '#9C6B4E' },
  { name: 'Workout', icon: 'Dumbbell', color: '#8C7262' },
  { name: 'Deep Focus', icon: 'Brain', color: '#7D5A4F' },
  { name: 'Evening Walk', icon: 'Footprints', color: '#B68D65' },
] as const;

interface DayCellInfo {
  date: DateString;
  dayNumber: string;
  weekdayInitial: string;
  isToday: boolean;
  isFuture: boolean;
}

/**
 * Builds the 14-day rolling window centered around Today:
 * Previous 7 days (-7..-1), Today (0), and Next 6 days (+1..+6).
 */
function buildRolling14DayWindow(today: DateString): DayCellInfo[] {
  const days: DayCellInfo[] = [];
  for (let offset = -7; offset <= 6; offset += 1) {
    const date = addDaysToDateString(today, offset);
    const [y, m, d] = date.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const weekday = dt.toLocaleDateString('en-US', { weekday: 'narrow' });
    days.push({
      date,
      dayNumber: String(d),
      weekdayInitial: weekday,
      isToday: offset === 0,
      isFuture: offset > 0,
    });
  }
  return days;
}

export default function HabitsScreen() {
  const { colors } = useAppTheme();
  const today = useMemo(() => getTodayDateString(), []);
  const rollingWindow = useMemo(() => buildRolling14DayWindow(today), [today]);

  const [habits, setHabits] = useState<HabitWithStats[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [selectedDetailHabitId, setSelectedDetailHabitId] = useState<number | null>(null);
  const [presetDraft, setPresetDraft] = useState<{
    name: string;
    icon: string;
    color: string;
  } | null>(null);

  const loadHabits = useCallback(async () => {
    const data = await getHabitsWithStats(today, false);
    setHabits(data);
  }, [today]);

  useFocusEffect(
    useCallback(() => {
      loadHabits();
    }, [loadHabits])
  );

  const selectedDetailHabit = useMemo(
    () => habits.find((h) => h.id === selectedDetailHabitId) ?? null,
    [habits, selectedDetailHabitId]
  );

  const handleOpenCreate = (preset?: { name: string; icon: string; color: string }) => {
    setEditingHabit(null);
    setPresetDraft(preset ?? null);
    setModalVisible(true);
  };

  const handleOpenEdit = (habit: Habit) => {
    setPresetDraft(null);
    setEditingHabit(habit);
    setModalVisible(true);
  };

  const handleSaveHabit = async (input: CreateHabitInput, editingId?: number) => {
    if (editingId !== undefined) {
      await updateHabit(editingId, input);
    } else {
      await createHabit(input);
    }
    await loadHabits();
  };

  const handleDeleteHabit = async (id: number) => {
    if (selectedDetailHabitId === id) {
      setSelectedDetailHabitId(null);
    }
    await deleteHabit(id);
    await loadHabits();
  };

  const confirmDeleteHabit = (habit: Habit) => {
    Alert.alert('Delete Habit', `Remove "${habit.name}" and its check-in history?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => handleDeleteHabit(habit.id),
      },
    ]);
  };

  const handleToggleDate = async (habitId: number, date: DateString) => {
    if (date > today) {
      return;
    }
    await toggleHabitLog(habitId, date);
    await loadHabits();
  };

  const completedTodayCount = habits.filter((h) => h.completedToday).length;
  const pastAndTodayDays = useMemo(
    () => rollingWindow.filter((d) => !d.isFuture),
    [rollingWindow]
  );

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Editorial Header */}
        <View style={styles.headerBlock}>
          <Text style={[styles.kicker, { color: colors.textSecondary }]}>DAILY RITUALS</Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Habit Tracker</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {habits.length > 0
              ? `${completedTodayCount} of ${habits.length} completed today`
              : 'Build quiet consistency, one cup and one day at a time'}
          </Text>
        </View>

        {/* Full-Width Pill Primary Add CTA when habits exist */}
        {habits.length > 0 ? (
          <Pressable
            onPress={() => handleOpenCreate()}
            style={({ pressed }) => [
              styles.primaryFullPillBtn,
              { backgroundColor: colors.espresso, opacity: pressed ? 0.88 : 1 },
            ]}
            accessibilityLabel="Add new habit"
          >
            <Plus size={18} color={colors.espressoText} strokeWidth={2.4} />
            <Text style={[styles.primaryFullPillBtnText, { color: colors.espressoText }]}>
              Add New Habit
            </Text>
          </Pressable>
        ) : null}

        {/* Habit Cards List */}
        {habits.length > 0 ? (
          <View style={styles.cardsColumn}>
            {habits.map((habit) => {
              const completedSet = new Set(habit.completedDates);
              const recentDoneCount = pastAndTodayDays.filter((d) =>
                completedSet.has(d.date)
              ).length;
              const consistencyPct = Math.round(
                (recentDoneCount / pastAndTodayDays.length) * 100
              );

              return (
                <View
                  key={habit.id}
                  style={[
                    styles.habitCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  {/* Capsule Habit Row with Square Rounded Espresso Checkbox on the Left */}
                  <View
                    style={[
                      styles.habitCapsuleRow,
                      { backgroundColor: colors.background, borderColor: colors.border },
                    ]}
                  >
                    <Pressable
                      onPress={() => handleToggleDate(habit.id, today)}
                      style={[
                        styles.squareCheckbox,
                        {
                          backgroundColor: habit.completedToday ? colors.espresso : colors.surface,
                          borderColor: habit.completedToday ? colors.espresso : colors.caramel,
                        },
                      ]}
                      accessibilityLabel={`Toggle ${habit.name} for today`}
                    >
                      {habit.completedToday ? (
                        <Check size={14} color={colors.espressoText} strokeWidth={2.8} />
                      ) : null}
                    </Pressable>

                    <Pressable
                      onPress={() => setSelectedDetailHabitId(habit.id)}
                      style={({ pressed }) => [
                        styles.habitIdentity,
                        { opacity: pressed ? 0.72 : 1 },
                      ]}
                      accessibilityLabel={`Open monthly calendar for ${habit.name}`}
                    >
                      <View
                        style={[
                          styles.iconBadge,
                          { backgroundColor: colors.surface, borderColor: colors.border },
                        ]}
                      >
                        <HabitIcon name={habit.icon} size={17} color={habit.color} />
                      </View>
                      <View style={styles.habitTextBlock}>
                        <Text
                          numberOfLines={1}
                          style={[styles.habitName, { color: colors.textPrimary }]}
                        >
                          {habit.name}
                        </Text>
                        <View style={styles.habitSubRow}>
                          <CalendarDays size={11} color={colors.textSecondary} />
                          <Text style={[styles.habitRate, { color: colors.textSecondary }]}>
                            {consistencyPct}% past 8d · Calendar
                          </Text>
                        </View>
                      </View>
                    </Pressable>

                    <View style={styles.cardActionCluster}>
                      <Pressable
                        onPress={() => handleOpenEdit(habit)}
                        hitSlop={8}
                        style={[styles.smallIconBtn, { backgroundColor: colors.surface }]}
                        accessibilityLabel={`Edit ${habit.name}`}
                      >
                        <Pencil size={13} color={colors.textSecondary} />
                      </Pressable>

                      <Pressable
                        onPress={() => confirmDeleteHabit(habit)}
                        hitSlop={8}
                        style={[styles.smallIconBtn, { backgroundColor: colors.surface }]}
                        accessibilityLabel={`Delete ${habit.name}`}
                      >
                        <Trash2 size={13} color={colors.textSecondary} />
                      </Pressable>
                    </View>
                  </View>

                  {/* Warm Caramel Habit Summary Tiles */}
                  <Pressable
                    onPress={() => setSelectedDetailHabitId(habit.id)}
                    style={styles.statsRow}
                  >
                    <View
                      style={[
                        styles.statTile,
                        { backgroundColor: colors.caramelSoft, borderColor: colors.border },
                      ]}
                    >
                      <Flame size={14} color={colors.espresso} strokeWidth={2.2} />
                      <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                        {habit.currentStreak}
                      </Text>
                      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                        {habit.currentStreak === 1 ? 'day streak' : 'days streak'}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statTile,
                        { backgroundColor: colors.caramelSoft, borderColor: colors.border },
                      ]}
                    >
                      <Award size={14} color={colors.espresso} strokeWidth={2.2} />
                      <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                        {habit.bestStreak}
                      </Text>
                      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                        best streak
                      </Text>
                    </View>
                  </Pressable>

                  {/* 14-Day Rolling Window: Row 1 = Past 7 days | Row 2 = Today + Next 6 days */}
                  <View style={[styles.gridContainer, { borderTopColor: colors.border }]}>
                    <View style={styles.gridHeaderRow}>
                      <Text style={[styles.gridTitle, { color: colors.textSecondary }]}>
                        PAST 7 DAYS · TODAY · NEXT 6 DAYS
                      </Text>
                      <Text style={[styles.gridFraction, { color: colors.textPrimary }]}>
                        {recentDoneCount}/{pastAndTodayDays.length}
                      </Text>
                    </View>

                    {[rollingWindow.slice(0, 7), rollingWindow.slice(7, 14)].map(
                      (weekRow, rowIdx) => (
                        <View key={rowIdx} style={styles.gridWeekRow}>
                          {weekRow.map((day) => {
                            const done = completedSet.has(day.date);
                            return (
                              <Pressable
                                key={day.date}
                                disabled={day.isFuture}
                                onPress={() => handleToggleDate(habit.id, day.date)}
                                style={({ pressed }) => [
                                  styles.daySquare,
                                  {
                                    backgroundColor: done
                                      ? habit.color
                                      : day.isToday
                                        ? colors.caramelSoft
                                        : day.isFuture
                                          ? 'transparent'
                                          : colors.background,
                                    borderColor: day.isToday
                                      ? colors.espresso
                                      : done
                                        ? habit.color
                                        : colors.border,
                                    borderWidth: day.isToday ? 2 : 1,
                                    borderStyle: day.isFuture ? 'dashed' : 'solid',
                                    opacity: day.isFuture ? 0.36 : pressed ? 0.78 : 1,
                                  },
                                ]}
                                accessibilityLabel={`${habit.name} on ${day.date}${day.isToday ? ' (Today)' : day.isFuture ? ' (Upcoming)' : ''}`}
                              >
                                {day.isToday ? (
                                  <View
                                    style={[
                                      styles.todayDot,
                                      { backgroundColor: done ? '#FFFDF9' : colors.espresso },
                                    ]}
                                  />
                                ) : null}
                                <Text
                                  style={[
                                    styles.dayWeekday,
                                    {
                                      color: done ? 'rgba(255,253,249,0.85)' : colors.textSecondary,
                                    },
                                  ]}
                                >
                                  {day.weekdayInitial}
                                </Text>
                                <Text
                                  style={[
                                    styles.dayNum,
                                    {
                                      color: done
                                        ? '#FFFDF9'
                                        : day.isFuture
                                          ? colors.textMuted
                                          : colors.textPrimary,
                                    },
                                  ]}
                                >
                                  {day.dayNumber}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      )
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          /* Cozy Coffee Empty State with Quick-Start Presets */
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.emptyIconCircle, { backgroundColor: colors.caramelSoft }]}>
              <Sparkles size={24} color={colors.espresso} strokeWidth={1.8} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              Start Your First Ritual
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Track gentle daily habits and watch your consistency grow alongside your diary.
            </Text>

            <Pressable
              onPress={() => handleOpenCreate()}
              style={[styles.primaryFullPillBtn, { backgroundColor: colors.espresso, marginBottom: 22 }]}
            >
              <Plus size={17} color={colors.espressoText} strokeWidth={2.4} />
              <Text style={[styles.primaryFullPillBtnText, { color: colors.espressoText }]}>
                Create a Habit
              </Text>
            </Pressable>

            <Text style={[styles.suggestionsLabel, { color: colors.textSecondary }]}>
              OR QUICK-START WITH A PRESET
            </Text>
            <View style={styles.suggestionsWrap}>
              {SUGGESTED_HABITS.map((preset) => (
                <Pressable
                  key={preset.name}
                  onPress={() => handleOpenCreate(preset)}
                  style={[
                    styles.suggestionChip,
                    { backgroundColor: colors.background, borderColor: colors.border },
                  ]}
                >
                  <HabitIcon name={preset.icon} size={14} color={preset.color} />
                  <Text style={[styles.suggestionText, { color: colors.textPrimary }]}>
                    {preset.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      <HabitDetailModal
        habit={selectedDetailHabit}
        onClose={() => setSelectedDetailHabitId(null)}
        onToggleDate={handleToggleDate}
        onEdit={handleOpenEdit}
      />

      <HabitEditorModal
        visible={modalVisible}
        existingHabit={editingHabit}
        initialPreset={presetDraft}
        onClose={() => setModalVisible(false)}
        onSave={handleSaveHabit}
        onDelete={handleDeleteHabit}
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
  headerBlock: {
    paddingHorizontal: 2,
  },
  kicker: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    marginBottom: 2,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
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
  cardsColumn: {
    gap: 14,
  },
  habitCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    gap: 12,
  },
  habitCapsuleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 10,
  },
  squareCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitTextBlock: {
    flex: 1,
  },
  habitName: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  habitSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  habitRate: {
    fontSize: 11,
    fontWeight: '500',
  },
  cardActionCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  smallIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statTile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  gridContainer: {
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  gridHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gridTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  gridFraction: {
    fontSize: 12,
    fontWeight: '700',
  },
  gridWeekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  daySquare: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  todayDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  dayWeekday: {
    fontSize: 9,
    fontWeight: '700',
    marginBottom: 1,
  },
  dayNum: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    marginTop: 4,
  },
  emptyIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 270,
    marginBottom: 18,
  },
  suggestionsLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  suggestionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  suggestionText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
