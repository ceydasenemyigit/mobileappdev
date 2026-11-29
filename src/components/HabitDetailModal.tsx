import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Award,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pencil,
  X,
} from 'lucide-react-native';

import { HabitIcon } from '@/components/HabitIcon';
import { getTodayDateString } from '@/db/database';
import { useAppTheme } from '@/theme';
import type { DateString, Habit, HabitWithStats } from '@/types';

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const FULL_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

interface CalendarDayCell {
  key: string;
  date: DateString | null;
  dayNumber: number | null;
  isToday: boolean;
  isFuture: boolean;
}

function buildMonthGrid(year: number, monthIndex: number, today: DateString): CalendarDayCell[] {
  // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const firstDayOfWeek = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: CalendarDayCell[] = [];

  for (let i = 0; i < firstDayOfWeek; i += 1) {
    cells.push({
      key: `empty-start-${i}`,
      date: null,
      dayNumber: null,
      isToday: false,
      isFuture: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({
      key: dateStr,
      date: dateStr,
      dayNumber: day,
      isToday: dateStr === today,
      isFuture: dateStr > today,
    });
  }

  const remainder = cells.length % 7;
  if (remainder !== 0) {
    for (let i = 0; i < 7 - remainder; i += 1) {
      cells.push({
        key: `empty-end-${i}`,
        date: null,
        dayNumber: null,
        isToday: false,
        isFuture: false,
      });
    }
  }

  return cells;
}

interface HabitDetailModalProps {
  habit: HabitWithStats | null;
  onClose: () => void;
  onToggleDate: (habitId: number, date: DateString) => Promise<void>;
  onEdit: (habit: Habit) => void;
}

export function HabitDetailModal({
  habit,
  onClose,
  onToggleDate,
  onEdit,
}: HabitDetailModalProps) {
  const { colors, fontPixel } = useAppTheme();
  const today = useMemo(() => getTodayDateString(), []);
  const [todayYear, todayMonth] = useMemo(() => {
    const [y, m] = today.split('-').map(Number);
    return [y, m - 1] as const;
  }, [today]);

  const [selectedYear, setSelectedYear] = useState(todayYear);
  const [selectedMonth, setSelectedMonth] = useState(todayMonth);
  const monthScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (habit) {
      setSelectedYear(todayYear);
      setSelectedMonth(todayMonth);
      setTimeout(() => {
        monthScrollRef.current?.scrollTo({
          x: Math.max(0, todayMonth * 62 - 90),
          animated: true,
        });
      }, 120);
    }
  }, [habit?.id, todayMonth, todayYear]);

  const completedSet = useMemo(
    () => new Set(habit?.completedDates ?? []),
    [habit?.completedDates]
  );

  const monthCells = useMemo(
    () => buildMonthGrid(selectedYear, selectedMonth, today),
    [selectedMonth, selectedYear, today]
  );

  const monthStats = useMemo(() => {
    const monthPrefix = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-`;
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    let completedInMonth = 0;
    for (const d of completedSet) {
      if (d.startsWith(monthPrefix)) {
        completedInMonth += 1;
      }
    }
    const pct = Math.round((completedInMonth / daysInMonth) * 100);
    return { completedInMonth, daysInMonth, pct };
  }, [completedSet, selectedMonth, selectedYear]);

  const monthsWithActivity = useMemo(() => {
    const set = new Set<number>();
    const yearPrefix = `${selectedYear}-`;
    for (const d of completedSet) {
      if (d.startsWith(yearPrefix)) {
        const m = Number(d.slice(5, 7)) - 1;
        if (m >= 0 && m <= 11) {
          set.add(m);
        }
      }
    }
    return set;
  }, [completedSet, selectedYear]);

  if (!habit) {
    return null;
  }

  const weeks: CalendarDayCell[][] = [];
  for (let i = 0; i < monthCells.length; i += 7) {
    weeks.push(monthCells.slice(i, i + 7));
  }

  return (
    <Modal
      visible={Boolean(habit)}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        edges={['top', 'bottom']}
      >
        <View
          style={[
            styles.header,
            { backgroundColor: colors.surface, borderBottomColor: colors.pixelBorder },
          ]}
        >
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={[
              styles.squareBtn,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.pixelBorder },
            ]}
            accessibilityLabel="Close habit detail"
          >
            <X size={18} color={colors.textPrimary} />
          </Pressable>

          <View style={styles.headerCenter}>
            <View
              style={[
                styles.headerIconBadge,
                { backgroundColor: habit.color, borderColor: colors.pixelBorder },
              ]}
            >
              <HabitIcon name={habit.icon} size={15} color="#FFFFFF" />
            </View>
            <Text
              numberOfLines={1}
              style={[styles.headerTitle, { color: colors.textPrimary, fontFamily: fontPixel }]}
            >
              {habit.name}
            </Text>
          </View>

          <Pressable
            onPress={() => {
              onClose();
              onEdit(habit);
            }}
            style={[
              styles.editBtn,
              { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
            ]}
          >
            <Pencil size={13} color={colors.textOnLight} strokeWidth={2.2} />
            <Text style={[styles.editBtnText, { color: colors.textOnLight, fontFamily: fontPixel }]}>
              Edit
            </Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Stats Strip */}
          <View style={styles.statsGrid}>
            <View
              style={[
                styles.statCard,
                { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
              ]}
            >
              <CalendarDays size={16} color={colors.textOnLight} strokeWidth={2.1} />
              <Text
                style={[styles.statNumber, { color: colors.textOnLight, fontFamily: fontPixel }]}
              >
                {monthStats.completedInMonth}
              </Text>
              <Text
                style={[styles.statLabel, { color: colors.textMutedOnLight, fontFamily: fontPixel }]}
              >
                {MONTH_LABELS[selectedMonth]} ({monthStats.pct}%)
              </Text>
            </View>

            <View
              style={[
                styles.statCard,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <Flame size={16} color={colors.accent} strokeWidth={2.1} />
              <Text
                style={[styles.statNumber, { color: colors.textPrimary, fontFamily: fontPixel }]}
              >
                {habit.currentStreak}d
              </Text>
              <Text
                style={[styles.statLabel, { color: colors.textSecondary, fontFamily: fontPixel }]}
              >
                Current
              </Text>
            </View>

            <View
              style={[
                styles.statCard,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <Award size={16} color={colors.accentGold} strokeWidth={2.1} />
              <Text
                style={[styles.statNumber, { color: colors.textPrimary, fontFamily: fontPixel }]}
              >
                {habit.bestStreak}d
              </Text>
              <Text
                style={[styles.statLabel, { color: colors.textSecondary, fontFamily: fontPixel }]}
              >
                Best
              </Text>
            </View>
          </View>

          {/* Year Switcher */}
          <View style={styles.yearSwitcherRow}>
            <Pressable
              onPress={() => setSelectedYear((y) => y - 1)}
              hitSlop={10}
              style={[
                styles.yearArrowBtn,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <ChevronLeft size={18} color={colors.textPrimary} />
            </Pressable>

            <Text style={[styles.yearHeading, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              {selectedYear}
            </Text>

            <Pressable
              onPress={() => setSelectedYear((y) => Math.min(todayYear + 1, y + 1))}
              hitSlop={10}
              style={[
                styles.yearArrowBtn,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <ChevronRight size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          {/* Horizontal Month Tabs (Jan – Dec) */}
          <ScrollView
            ref={monthScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.monthTabsRow}
          >
            {MONTH_LABELS.map((label, idx) => {
              const active = idx === selectedMonth;
              const hasActivity = monthsWithActivity.has(idx);
              return (
                <Pressable
                  key={label}
                  onPress={() => setSelectedMonth(idx)}
                  style={[
                    styles.monthTab,
                    {
                      backgroundColor: active ? colors.surfaceLight : colors.surface,
                      borderColor: colors.pixelBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.monthTabText,
                      {
                        color: active ? colors.textOnLight : colors.textSecondary,
                        fontFamily: fontPixel,
                      },
                    ]}
                  >
                    {label}
                  </Text>
                  <View
                    style={[
                      styles.monthTabDot,
                      {
                        backgroundColor: hasActivity
                          ? active
                            ? habit.color
                            : colors.accent
                          : 'transparent',
                      },
                    ]}
                  />
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Full Monthly Calendar Grid */}
          <View
            style={[
              styles.calendarCard,
              { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
            ]}
          >
            <View style={styles.calendarCardHeader}>
              <Text
                style={[
                  styles.calendarMonthTitle,
                  { color: colors.surfaceLight, fontFamily: fontPixel },
                ]}
              >
                {FULL_MONTH_NAMES[selectedMonth]} {selectedYear}
              </Text>
              <Text
                style={[
                  styles.calendarCountText,
                  { color: colors.accent, fontFamily: fontPixel },
                ]}
              >
                {monthStats.completedInMonth}/{monthStats.daysInMonth}
              </Text>
            </View>

            <View style={styles.weekdayRow}>
              {WEEKDAY_HEADERS.map((wd) => (
                <Text
                  key={wd}
                  style={[styles.weekdayLabel, { color: colors.textSecondary, fontFamily: fontPixel }]}
                >
                  {wd}
                </Text>
              ))}
            </View>

            <View style={styles.weeksColumn}>
              {weeks.map((week, wIdx) => (
                <View key={wIdx} style={styles.weekRow}>
                  {week.map((cell) => {
                    if (!cell.date || cell.dayNumber === null) {
                      return <View key={cell.key} style={styles.dayCellSpacer} />;
                    }

                    const completed = completedSet.has(cell.date);
                    return (
                      <Pressable
                        key={cell.key}
                        disabled={cell.isFuture}
                        onPress={() => {
                          if (cell.date && !cell.isFuture) {
                            onToggleDate(habit.id, cell.date);
                          }
                        }}
                        style={({ pressed }) => [
                          styles.dayCell,
                          {
                            backgroundColor: completed
                              ? habit.color
                              : cell.isFuture
                                ? colors.surfaceInput
                                : colors.surfaceElevated,
                            borderColor: cell.isToday ? colors.accentGold : colors.pixelBorder,
                            borderWidth: 2,
                            opacity: cell.isFuture ? 0.35 : pressed ? 0.78 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayCellNumber,
                            {
                              color: completed
                                ? '#FFFFFF'
                                : cell.isFuture
                                  ? colors.textMuted
                                  : colors.textPrimary,
                              fontFamily: fontPixel,
                            },
                          ]}
                        >
                          {cell.dayNumber}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            <Text style={[styles.calendarHint, { color: colors.textSecondary }]}>
              Tap any past date or today to toggle completion. Future dates unlock automatically.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 3,
    gap: 10,
  },
  squareBtn: {
    width: 34,
    height: 34,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  headerIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 5,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 14, fontWeight: '700', flexShrink: 1 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 2,
  },
  editBtnText: { fontSize: 12, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 36, gap: 14 },
  statsGrid: { flexDirection: 'row', gap: 8 },
  statCard: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 4,
  },
  statNumber: { fontSize: 20, fontWeight: '700', marginTop: 2 },
  statLabel: { fontSize: 10, fontWeight: '700', textAlign: 'center' },
  yearSwitcherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  yearArrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearHeading: { fontSize: 18, fontWeight: '700' },
  monthTabsRow: { gap: 6, paddingHorizontal: 2, paddingBottom: 2 },
  monthTab: {
    width: 54,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  monthTabText: { fontSize: 12, fontWeight: '700' },
  monthTabDot: { width: 5, height: 5, borderRadius: 1 },
  calendarCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: 14,
    gap: 10,
  },
  calendarCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  calendarMonthTitle: { fontSize: 15, fontWeight: '700' },
  calendarCountText: { fontSize: 12, fontWeight: '700' },
  weekdayRow: { flexDirection: 'row', justifyContent: 'space-between' },
  weekdayLabel: { flex: 1, textAlign: 'center', fontSize: 10, fontWeight: '700' },
  weeksColumn: { gap: 6 },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 5 },
  dayCellSpacer: { flex: 1, aspectRatio: 1 },
  dayCell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellNumber: { fontSize: 12, fontWeight: '700' },
  calendarHint: { fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 4 },
});
