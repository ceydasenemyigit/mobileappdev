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
  Trash2,
} from 'lucide-react-native';

import { HabitDetailModal } from '@/components/HabitDetailModal';
import { HabitEditorModal } from '@/components/HabitEditorModal';
import { HabitIcon } from '@/components/HabitIcon';
import { PixelCompanion, PixelLeaf } from '@/components/PixelArt';
import { useCompanion } from '@/context/CompanionContext';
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
  { name: 'Read 20 min', icon: 'Book', color: '#4E734D' },
  { name: 'Hydrate', icon: 'Droplets', color: '#6A8EAE' },
  { name: 'Workout', icon: 'Dumbbell', color: '#C9845B' },
  { name: 'Deep Focus', icon: 'Brain', color: '#B57A9E' },
  { name: 'Forest Walk', icon: 'Footprints', color: '#8AA86B' },
] as const;

interface DayCellInfo {
  date: DateString;
  dayNumber: string;
  weekdayInitial: string;
  isToday: boolean;
  isFuture: boolean;
}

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
  const { colors, fontPixel } = useAppTheme();
  const { avatar } = useCompanion();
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
        {/* Pixel Title Banner */}
        <View
          style={[
            styles.titleBanner,
            { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
          ]}
        >
          <View style={styles.titleLeft}>
            <PixelLeaf size={20} />
            <View>
              <Text style={[styles.kicker, { color: colors.textMutedOnLight, fontFamily: fontPixel }]}>
                DAILY QUESTS
              </Text>
              <Text style={[styles.title, { color: colors.textOnLight, fontFamily: fontPixel }]}>
                HABIT TRACKER
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => handleOpenCreate()}
            style={({ pressed }) => [
              styles.addSquareBtn,
              {
                backgroundColor: colors.primary,
                borderColor: colors.pixelBorder,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
            accessibilityLabel="Add new habit"
          >
            <Plus size={20} color={colors.primaryText} strokeWidth={2.6} />
          </Pressable>
        </View>

        <Text
          style={[styles.subtitle, { color: colors.textMutedOnBackground, fontFamily: fontPixel }]}
        >
          {habits.length > 0
            ? `${completedTodayCount}/${habits.length} COMPLETED TODAY · TAP CARD FOR CALENDAR`
            : 'BUILD STEADY FOREST HABITS DAY BY DAY'}
        </Text>

        {/* Habit Cards */}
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
                    { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                  ]}
                >
                  {/* Top Row */}
                  <View
                    style={[
                      styles.habitHeaderRow,
                      {
                        backgroundColor: colors.surfaceElevated,
                        borderColor: colors.pixelBorder,
                      },
                    ]}
                  >
                    <Pressable
                      onPress={() => handleToggleDate(habit.id, today)}
                      style={[
                        styles.pixelCheckbox,
                        {
                          backgroundColor: habit.completedToday ? habit.color : colors.surface,
                          borderColor: colors.pixelBorder,
                        },
                      ]}
                      accessibilityLabel={`Toggle ${habit.name} for today`}
                    >
                      {habit.completedToday ? (
                        <Check size={14} color="#FFFFFF" strokeWidth={3} />
                      ) : null}
                    </Pressable>

                    <Pressable
                      onPress={() => setSelectedDetailHabitId(habit.id)}
                      style={({ pressed }) => [
                        styles.habitIdentity,
                        { opacity: pressed ? 0.72 : 1 },
                      ]}
                    >
                      <View
                        style={[
                          styles.iconBadge,
                          { backgroundColor: habit.color, borderColor: colors.pixelBorder },
                        ]}
                      >
                        <HabitIcon name={habit.icon} size={16} color="#FFFFFF" />
                      </View>
                      <View style={styles.habitTextBlock}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.habitName,
                            { color: colors.textPrimary, fontFamily: fontPixel },
                          ]}
                        >
                          {habit.name}
                        </Text>
                        <View style={styles.habitSubRow}>
                          <CalendarDays size={11} color={colors.accent} />
                          <Text
                            style={[
                              styles.habitRate,
                              { color: colors.textSecondary, fontFamily: fontPixel },
                            ]}
                          >
                            {consistencyPct}% · Calendar
                          </Text>
                        </View>
                      </View>
                    </Pressable>

                    <View style={styles.cardActionCluster}>
                      <Pressable
                        onPress={() => handleOpenEdit(habit)}
                        hitSlop={8}
                        style={[
                          styles.smallIconBtn,
                          { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                        ]}
                      >
                        <Pencil size={13} color={colors.textSecondary} />
                      </Pressable>

                      <Pressable
                        onPress={() => confirmDeleteHabit(habit)}
                        hitSlop={8}
                        style={[
                          styles.smallIconBtn,
                          { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                        ]}
                      >
                        <Trash2 size={13} color={colors.danger} />
                      </Pressable>
                    </View>
                  </View>

                  {/* Streak Badges */}
                  <Pressable
                    onPress={() => setSelectedDetailHabitId(habit.id)}
                    style={styles.statsRow}
                  >
                    <View
                      style={[
                        styles.statTile,
                        { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
                      ]}
                    >
                      <Flame size={14} color={colors.textOnLight} strokeWidth={2.2} />
                      <Text
                        style={[
                          styles.statValue,
                          { color: colors.textOnLight, fontFamily: fontPixel },
                        ]}
                      >
                        {habit.currentStreak}d
                      </Text>
                      <Text
                        style={[
                          styles.statLabel,
                          { color: colors.textMutedOnLight, fontFamily: fontPixel },
                        ]}
                      >
                        current
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statTile,
                        { backgroundColor: colors.surfaceElevated, borderColor: colors.pixelBorder },
                      ]}
                    >
                      <Award size={14} color={colors.accentGold} strokeWidth={2.2} />
                      <Text
                        style={[
                          styles.statValue,
                          { color: colors.textPrimary, fontFamily: fontPixel },
                        ]}
                      >
                        {habit.bestStreak}d
                      </Text>
                      <Text
                        style={[
                          styles.statLabel,
                          { color: colors.textSecondary, fontFamily: fontPixel },
                        ]}
                      >
                        best
                      </Text>
                    </View>
                  </Pressable>

                  {/* 14-Day Rolling Window: Past 7 + Today + Next 6 */}
                  <View style={[styles.gridContainer, { borderTopColor: colors.surfaceElevated }]}>
                    <View style={styles.gridHeaderRow}>
                      <Text
                        style={[
                          styles.gridTitle,
                          { color: colors.textSecondary, fontFamily: fontPixel },
                        ]}
                      >
                        PAST 7 · TODAY · NEXT 6
                      </Text>
                      <Text
                        style={[
                          styles.gridFraction,
                          { color: colors.accent, fontFamily: fontPixel },
                        ]}
                      >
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
                                      : day.isFuture
                                        ? colors.surfaceInput
                                        : colors.surfaceElevated,
                                    borderColor: day.isToday
                                      ? colors.accentGold
                                      : colors.pixelBorder,
                                    borderWidth: 2,
                                    opacity: day.isFuture ? 0.36 : pressed ? 0.78 : 1,
                                  },
                                ]}
                              >
                                {day.isToday ? (
                                  <View
                                    style={[
                                      styles.todayDot,
                                      { backgroundColor: colors.accentGold },
                                    ]}
                                  />
                                ) : null}
                                <Text
                                  style={[
                                    styles.dayWeekday,
                                    {
                                      color: done ? colors.surfaceLight : colors.textSecondary,
                                      fontFamily: fontPixel,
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
                                        ? '#FFFFFF'
                                        : day.isFuture
                                          ? colors.textMuted
                                          : colors.textPrimary,
                                      fontFamily: fontPixel,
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
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
            ]}
          >
            <PixelCompanion avatar={avatar} variant="sitting" size={64} />
            <Text
              style={[styles.emptyTitle, { color: colors.surfaceLight, fontFamily: fontPixel }]}
            >
              NO HABITS YET
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Create your first daily quest or quick-start with a forest preset below.
            </Text>

            <Pressable
              onPress={() => handleOpenCreate()}
              style={[
                styles.emptyCtaBtn,
                { backgroundColor: colors.primary, borderColor: colors.pixelBorder },
              ]}
            >
              <Plus size={16} color={colors.primaryText} strokeWidth={2.6} />
              <Text
                style={[styles.emptyCtaText, { color: colors.primaryText, fontFamily: fontPixel }]}
              >
                Create a Habit
              </Text>
            </Pressable>

            <View style={styles.suggestionsWrap}>
              {SUGGESTED_HABITS.map((preset) => (
                <Pressable
                  key={preset.name}
                  onPress={() => handleOpenCreate(preset)}
                  style={[
                    styles.suggestionChip,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.pixelBorder },
                  ]}
                >
                  <HabitIcon name={preset.icon} size={13} color={preset.color} />
                  <Text
                    style={[
                      styles.suggestionText,
                      { color: colors.textPrimary, fontFamily: fontPixel },
                    ]}
                  >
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
  flex: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 38, gap: 14 },
  titleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 5,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  titleLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  kicker: { fontSize: 10, fontWeight: '700', letterSpacing: 1.4 },
  title: { fontSize: 18, fontWeight: '700', letterSpacing: 0.8 },
  addSquareBtn: {
    width: 40,
    height: 40,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8, paddingHorizontal: 2 },
  cardsColumn: { gap: 14 },
  habitCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 13,
    gap: 12,
  },
  habitHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  pixelCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitIdentity: { flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 5,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitTextBlock: { flex: 1 },
  habitName: { fontSize: 14, fontWeight: '700' },
  habitSubRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  habitRate: { fontSize: 10 },
  cardActionCluster: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  smallIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 5,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: { flexDirection: 'row', gap: 8 },
  statTile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 2,
  },
  statValue: { fontSize: 14, fontWeight: '700' },
  statLabel: { fontSize: 11, fontWeight: '700' },
  gridContainer: { paddingTop: 10, borderTopWidth: 1, gap: 7 },
  gridHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  gridTitle: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  gridFraction: { fontSize: 11, fontWeight: '700' },
  gridWeekRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 5 },
  daySquare: {
    flex: 1,
    height: 44,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  todayDot: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 5,
    height: 5,
    borderRadius: 1,
  },
  dayWeekday: { fontSize: 9, fontWeight: '700', marginBottom: 1 },
  dayNum: { fontSize: 12, fontWeight: '700' },
  emptyCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 22,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', letterSpacing: 1 },
  emptySubtitle: { fontSize: 13, textAlign: 'center', lineHeight: 20, maxWidth: 260 },
  emptyCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    marginVertical: 6,
  },
  emptyCtaText: { fontSize: 13, fontWeight: '700' },
  suggestionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 2,
  },
  suggestionText: { fontSize: 11, fontWeight: '700' },
});
