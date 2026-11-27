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
import { Award, Check, Flame, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react-native';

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
  { name: 'Read 20 min', icon: 'Book', color: '#4A7C59' },
  { name: 'Hydrate', icon: 'Droplets', color: '#5B8FB9' },
  { name: 'Workout', icon: 'Dumbbell', color: '#D97757' },
  { name: 'Deep Focus', icon: 'Brain', color: '#9B72AA' },
  { name: 'Evening Walk', icon: 'Footprints', color: '#E0A96D' },
] as const;

interface DayCellInfo {
  date: DateString;
  dayNumber: string;
  weekdayInitial: string;
  isToday: boolean;
}

function buildRecentDays(today: DateString, count: number): DayCellInfo[] {
  const days: DayCellInfo[] = [];
  for (let offset = -(count - 1); offset <= 0; offset += 1) {
    const date = addDaysToDateString(today, offset);
    const [y, m, d] = date.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const weekday = dt.toLocaleDateString('en-US', { weekday: 'narrow' });
    days.push({
      date,
      dayNumber: String(d),
      weekdayInitial: weekday,
      isToday: offset === 0,
    });
  }
  return days;
}

export default function HabitsScreen() {
  const { colors } = useAppTheme();
  const today = useMemo(() => getTodayDateString(), []);
  const recent14Days = useMemo(() => buildRecentDays(today, 14), [today]);

  const [habits, setHabits] = useState<HabitWithStats[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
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
    await toggleHabitLog(habitId, date);
    await loadHabits();
  };

  const completedTodayCount = habits.filter((h) => h.completedToday).length;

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
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.kicker, { color: colors.terracotta }]}>DAILY RITUALS</Text>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Habit Tracker</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {habits.length > 0
                ? `${completedTodayCount} of ${habits.length} completed today`
                : 'Build quiet consistency, one day at a time'}
            </Text>
          </View>

          <Pressable
            onPress={() => handleOpenCreate()}
            style={({ pressed }) => [
              styles.addButton,
              { backgroundColor: colors.sage, opacity: pressed ? 0.85 : 1 },
            ]}
            accessibilityLabel="Add new habit"
          >
            <Plus size={22} color="#FFFFFF" strokeWidth={2.4} />
          </Pressable>
        </View>

        {/* Habit Cards List */}
        {habits.length > 0 ? (
          <View style={styles.cardsColumn}>
            {habits.map((habit) => {
              const completedSet = new Set(habit.completedDates);
              const last14Completed = recent14Days.filter((d) => completedSet.has(d.date)).length;
              const consistencyPct = Math.round((last14Completed / recent14Days.length) * 100);

              return (
                <View
                  key={habit.id}
                  style={[
                    styles.habitCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  {/* Top Row: Icon, Title, Edit/Delete, Today Toggle */}
                  <View style={styles.cardTopRow}>
                    <View style={styles.habitIdentity}>
                      <View
                        style={[
                          styles.iconBadge,
                          { backgroundColor: `${habit.color}20`, borderColor: `${habit.color}40` },
                        ]}
                      >
                        <HabitIcon name={habit.icon} size={20} color={habit.color} />
                      </View>
                      <View style={styles.habitTextBlock}>
                        <Text
                          numberOfLines={1}
                          style={[styles.habitName, { color: colors.textPrimary }]}
                        >
                          {habit.name}
                        </Text>
                        <Text style={[styles.habitRate, { color: colors.textMuted }]}>
                          {consistencyPct}% over last 14 days
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardActionCluster}>
                      <Pressable
                        onPress={() => handleOpenEdit(habit)}
                        hitSlop={8}
                        style={[
                          styles.smallIconBtn,
                          { backgroundColor: colors.surfaceMuted },
                        ]}
                        accessibilityLabel={`Edit ${habit.name}`}
                      >
                        <Pencil size={14} color={colors.textSecondary} />
                      </Pressable>

                      <Pressable
                        onPress={() => confirmDeleteHabit(habit)}
                        hitSlop={8}
                        style={[
                          styles.smallIconBtn,
                          { backgroundColor: colors.surfaceMuted },
                        ]}
                        accessibilityLabel={`Delete ${habit.name}`}
                      >
                        <Trash2 size={14} color={colors.textSecondary} />
                      </Pressable>

                      <Pressable
                        onPress={() => handleToggleDate(habit.id, today)}
                        style={({ pressed }) => [
                          styles.todayToggleBtn,
                          {
                            backgroundColor: habit.completedToday ? habit.color : colors.background,
                            borderColor: habit.completedToday ? habit.color : colors.border,
                            opacity: pressed ? 0.85 : 1,
                          },
                        ]}
                        accessibilityLabel={`Toggle ${habit.name} for today`}
                      >
                        <Check
                          size={18}
                          color={habit.completedToday ? '#FFFFFF' : colors.textMuted}
                          strokeWidth={2.6}
                        />
                      </Pressable>
                    </View>
                  </View>

                  {/* Streak Stats */}
                  <View style={styles.statsRow}>
                    <View
                      style={[
                        styles.statPill,
                        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                      ]}
                    >
                      <Flame size={14} color={habit.color} strokeWidth={2.2} />
                      <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                        {habit.currentStreak}
                      </Text>
                      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                        {habit.currentStreak === 1 ? 'day current' : 'days current'}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statPill,
                        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                      ]}
                    >
                      <Award size={14} color={colors.gold} strokeWidth={2.2} />
                      <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                        {habit.bestStreak}
                      </Text>
                      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                        best streak
                      </Text>
                    </View>
                  </View>

                  {/* Interactive 14-Day Mini Consistency Grid (2 rows × 7 days) */}
                  <View style={[styles.gridContainer, { borderTopColor: colors.border }]}>
                    <View style={styles.gridHeaderRow}>
                      <Text style={[styles.gridTitle, { color: colors.textMuted }]}>
                        LAST 14 DAYS · TAP ANY DAY TO TOGGLE
                      </Text>
                      <Text style={[styles.gridFraction, { color: colors.textSecondary }]}>
                        {last14Completed}/14
                      </Text>
                    </View>

                    {[recent14Days.slice(0, 7), recent14Days.slice(7, 14)].map((weekRow, rowIdx) => (
                      <View key={rowIdx} style={styles.gridWeekRow}>
                        {weekRow.map((day) => {
                          const done = completedSet.has(day.date);
                          return (
                            <Pressable
                              key={day.date}
                              onPress={() => handleToggleDate(habit.id, day.date)}
                              style={({ pressed }) => [
                                styles.daySquare,
                                {
                                  backgroundColor: done ? habit.color : colors.surfaceMuted,
                                  borderColor: day.isToday
                                    ? done
                                      ? colors.textPrimary
                                      : habit.color
                                    : done
                                      ? habit.color
                                      : colors.border,
                                  borderWidth: day.isToday ? 1.8 : 1,
                                  opacity: pressed ? 0.78 : 1,
                                },
                              ]}
                              accessibilityLabel={`${habit.name} on ${day.date}`}
                            >
                              <Text
                                style={[
                                  styles.dayWeekday,
                                  {
                                    color: done ? 'rgba(255,255,255,0.82)' : colors.textMuted,
                                  },
                                ]}
                              >
                                {day.weekdayInitial}
                              </Text>
                              <Text
                                style={[
                                  styles.dayNum,
                                  { color: done ? '#FFFFFF' : colors.textPrimary },
                                ]}
                              >
                                {day.dayNumber}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    ))}
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          /* Warm Editorial Empty State with Quick-Start Suggestions */
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.emptyIconCircle, { backgroundColor: colors.sageSoft }]}>
              <Sparkles size={24} color={colors.sage} strokeWidth={1.8} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              Start Your First Ritual
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Track gentle daily habits and watch your consistency grow alongside your journal.
            </Text>

            <Pressable
              onPress={() => handleOpenCreate()}
              style={[styles.emptyCtaBtn, { backgroundColor: colors.sage }]}
            >
              <Plus size={16} color="#FFFFFF" strokeWidth={2.4} />
              <Text style={styles.emptyCtaText}>Create a Habit</Text>
            </Pressable>

            <Text style={[styles.suggestionsLabel, { color: colors.textMuted }]}>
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
    paddingTop: 10,
    paddingBottom: 36,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardsColumn: {
    gap: 14,
  },
  habitCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  habitIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitTextBlock: {
    flex: 1,
  },
  habitName: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  habitRate: {
    fontSize: 12,
    marginTop: 2,
  },
  cardActionCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  smallIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayToggleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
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
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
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
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    marginTop: 8,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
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
  emptyCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    marginBottom: 22,
  },
  emptyCtaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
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
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  suggestionText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
