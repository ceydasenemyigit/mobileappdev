import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import {
  BookMarked,
  BookOpenText,
  CheckSquare,
  ChevronRight,
  Fingerprint,
  Flame,
  KeyRound,
  Lock,
  Quote,
  Search,
  Share2,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  X,
} from 'lucide-react-native';

import { useAppLock } from '@/components/LockScreen';
import { PinSetupModal, type PinModalMode } from '@/components/PinSetupModal';
import {
  getAvailableActivityYears,
  getSavedQuotes,
  getYearInReviewStats,
} from '@/db/database';
import { useAppTheme } from '@/theme';
import type { DailyQuote, YearInReviewStats } from '@/types';

const EMPTY_STATS = (year: number): YearInReviewStats => ({
  year,
  totalJournalEntries: 0,
  totalCompletedTodos: 0,
  totalAchievements: 0,
  averageMood: null,
  booksRead: 0,
  moviesAndSeriesWatched: 0,
  totalHabitCheckIns: 0,
  topHabitStreak: null,
  quotesCount: 0,
  categoryBreakdown: {},
});

export default function InsightsScreen() {
  const { isDark, colors } = useAppTheme();
  const {
    hasPin,
    biometricsAvailable,
    biometricsEnabled,
    biometricLabel,
    lockNow,
    setNewPin,
    disablePin,
    toggleBiometrics,
    refreshConfig,
  } = useAppLock();

  const currentYear = useMemo(() => new Date().getFullYear(), []);
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [availableYears, setAvailableYears] = useState<number[]>([currentYear, currentYear - 1]);
  const [stats, setStats] = useState<YearInReviewStats>(() => EMPTY_STATS(currentYear));
  const [quotes, setQuotes] = useState<DailyQuote[]>([]);
  const [quoteSearch, setQuoteSearch] = useState('');

  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<PinModalMode>('create');

  const loadInsightsData = useCallback(
    async (targetYear: number) => {
      const [years, yearStats, savedQuotes] = await Promise.all([
        getAvailableActivityYears(),
        getYearInReviewStats(targetYear),
        getSavedQuotes(),
      ]);
      setAvailableYears(years);
      setStats(yearStats);
      setQuotes(savedQuotes);
    },
    []
  );

  useFocusEffect(
    useCallback(() => {
      loadInsightsData(selectedYear);
      refreshConfig();
    }, [loadInsightsData, refreshConfig, selectedYear])
  );

  const handleSelectYear = (year: number) => {
    setSelectedYear(year);
    loadInsightsData(year);
  };

  const filteredQuotes = useMemo(() => {
    const query = quoteSearch.trim().toLowerCase();
    if (!query) {
      return quotes;
    }
    return quotes.filter(
      (item) =>
        item.quote.toLowerCase().includes(query) ||
        item.title.toLowerCase().includes(query) ||
        item.creator.toLowerCase().includes(query)
    );
  }, [quoteSearch, quotes]);

  const handleShareQuote = async (item: DailyQuote) => {
    try {
      await Share.share({
        message: `“${item.quote}”\n— ${item.title}, ${item.creator}`,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const openPinModal = (mode: PinModalMode) => {
    setPinModalMode(mode);
    setPinModalVisible(true);
  };

  const handleSavePin = async (pin: string) => {
    await setNewPin(pin);
    Alert.alert(
      'App Lock Updated',
      pinModalMode === 'change'
        ? 'Your 4-digit PIN has been changed.'
        : 'Your 4-digit PIN lock is now active.'
    );
  };

  const handleDisablePin = async () => {
    await disablePin();
    Alert.alert('App Lock Disabled', 'PIN protection has been turned off.');
  };

  const totalMediaCount = stats.booksRead + stats.moviesAndSeriesWatched;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Editorial Header */}
        <View style={styles.headerBlock}>
          <Text style={[styles.kicker, { color: colors.terracotta }]}>REFLECTION & SETTINGS</Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Year in Review</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Your personal life archive at a glance
          </Text>
        </View>

        {/* A. Year Selector Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.yearRow}
        >
          {availableYears.map((yr) => {
            const active = yr === selectedYear;
            return (
              <Pressable
                key={yr}
                onPress={() => handleSelectYear(yr)}
                style={[
                  styles.yearPill,
                  {
                    backgroundColor: active ? colors.sage : colors.surface,
                    borderColor: active ? colors.sage : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.yearPillText,
                    { color: active ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  {yr}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* A. 2x2 Bento Summary Grid */}
        <View style={styles.bentoGrid}>
          {/* 1. Journal Entries Written */}
          <View
            style={[
              styles.bentoCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.bentoIconWrap, { backgroundColor: colors.terracottaSoft }]}>
              <BookOpenText size={18} color={colors.terracotta} strokeWidth={2} />
            </View>
            <Text style={[styles.bentoValue, { color: colors.textPrimary }]}>
              {stats.totalJournalEntries}
            </Text>
            <Text style={[styles.bentoTitle, { color: colors.textPrimary }]}>
              Journal Entries
            </Text>
            <Text style={[styles.bentoMeta, { color: colors.textMuted }]}>
              {stats.averageMood !== null
                ? `Avg mood ${stats.averageMood} / 5`
                : `Written in ${selectedYear}`}
            </Text>
          </View>

          {/* 2. Tasks Completed */}
          <View
            style={[
              styles.bentoCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.bentoIconWrap, { backgroundColor: colors.sageSoft }]}>
              <CheckSquare size={18} color={colors.sage} strokeWidth={2} />
            </View>
            <Text style={[styles.bentoValue, { color: colors.textPrimary }]}>
              {stats.totalCompletedTodos}
            </Text>
            <Text style={[styles.bentoTitle, { color: colors.textPrimary }]}>
              Tasks Completed
            </Text>
            <Text style={[styles.bentoMeta, { color: colors.textMuted }]}>
              Checked off in {selectedYear}
            </Text>
          </View>

          {/* 3. Books & Movies */}
          <View
            style={[
              styles.bentoCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.bentoIconWrap, { backgroundColor: colors.goldSoft }]}>
              <BookMarked size={18} color={colors.gold} strokeWidth={2} />
            </View>
            <Text style={[styles.bentoValue, { color: colors.textPrimary }]}>
              {totalMediaCount}
            </Text>
            <Text style={[styles.bentoTitle, { color: colors.textPrimary }]}>
              Books & Movies
            </Text>
            <Text style={[styles.bentoMeta, { color: colors.textMuted }]}>
              {stats.booksRead} books · {stats.moviesAndSeriesWatched} screen
            </Text>
          </View>

          {/* 4. Top Habit & Best Streak */}
          <View
            style={[
              styles.bentoCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.bentoIconWrap,
                {
                  backgroundColor: stats.topHabitStreak
                    ? `${stats.topHabitStreak.habitColor}22`
                    : colors.sageSoft,
                },
              ]}
            >
              <Flame
                size={18}
                color={stats.topHabitStreak?.habitColor ?? colors.sage}
                strokeWidth={2}
              />
            </View>
            <Text style={[styles.bentoValue, { color: colors.textPrimary }]}>
              {stats.topHabitStreak ? `${stats.topHabitStreak.streak}d` : '0d'}
            </Text>
            <Text style={[styles.bentoTitle, { color: colors.textPrimary }]}>Best Streak</Text>
            <Text numberOfLines={1} style={[styles.bentoMeta, { color: colors.textMuted }]}>
              {stats.topHabitStreak ? stats.topHabitStreak.habitName : 'Log habits to track'}
            </Text>
          </View>
        </View>

        {/* Annual Activity Pulse Strip */}
        <View
          style={[
            styles.pulseStrip,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.pulseItem}>
            <Sparkles size={15} color={colors.sage} strokeWidth={2} />
            <Text style={[styles.pulseText, { color: colors.textSecondary }]}>
              <Text style={[styles.pulseStrong, { color: colors.textPrimary }]}>
                {stats.totalHabitCheckIns}
              </Text>{' '}
              habit check-ins in {selectedYear}
            </Text>
          </View>
          <View style={[styles.pulseDivider, { backgroundColor: colors.border }]} />
          <View style={styles.pulseItem}>
            <Quote size={14} color={colors.terracotta} strokeWidth={2.2} />
            <Text style={[styles.pulseText, { color: colors.textSecondary }]}>
              <Text style={[styles.pulseStrong, { color: colors.textPrimary }]}>
                {stats.quotesCount}
              </Text>{' '}
              saved quotes
            </Text>
          </View>
        </View>

        {/* B. Quotes Jar ("Collected Quotes") */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleRow}>
              <Quote size={17} color={colors.terracotta} strokeWidth={2.2} />
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Quotes Jar</Text>
            </View>
            <Text style={[styles.sectionMeta, { color: colors.textMuted }]}>
              {quotes.length} {quotes.length === 1 ? 'quote' : 'quotes'}
            </Text>
          </View>

          {quotes.length > 0 ? (
            <>
              {/* Search Filter */}
              <View
                style={[
                  styles.searchBar,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Search size={16} color={colors.textMuted} />
                <TextInput
                  value={quoteSearch}
                  onChangeText={setQuoteSearch}
                  placeholder="Filter quotes by text, title, or author..."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.searchInput, { color: colors.textPrimary }]}
                />
                {quoteSearch.length > 0 ? (
                  <Pressable onPress={() => setQuoteSearch('')} hitSlop={8}>
                    <X size={16} color={colors.textMuted} />
                  </Pressable>
                ) : null}
              </View>

              {filteredQuotes.length > 0 ? (
                <View style={styles.quotesList}>
                  {filteredQuotes.map((item) => (
                    <View
                      key={item.id}
                      style={[
                        styles.quoteCard,
                        {
                          backgroundColor: isDark ? colors.surface : '#F6F2EA',
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View
                        style={[styles.quoteAccentBar, { backgroundColor: colors.terracotta }]}
                      />
                      <View style={styles.quoteInner}>
                        <Text style={[styles.quoteBody, { color: colors.textPrimary }]}>
                          “{item.quote}”
                        </Text>

                        <View style={styles.quoteFooter}>
                          <View style={styles.quoteAttributionCol}>
                            <Text
                              numberOfLines={1}
                              style={[styles.quoteTitle, { color: colors.textPrimary }]}
                            >
                              {item.title}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={[styles.quoteCreator, { color: colors.textSecondary }]}
                            >
                              {item.creator} · {item.type.toUpperCase()}
                            </Text>
                          </View>

                          <Pressable
                            onPress={() => handleShareQuote(item)}
                            hitSlop={8}
                            style={[
                              styles.shareBtn,
                              { backgroundColor: colors.surface, borderColor: colors.border },
                            ]}
                            accessibilityLabel="Copy or share quote"
                          >
                            <Share2 size={13} color={colors.textSecondary} />
                            <Text style={[styles.shareBtnText, { color: colors.textSecondary }]}>
                              Share
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <View
                  style={[
                    styles.emptyQuotesCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.emptyQuotesText, { color: colors.textMuted }]}>
                    No quotes match “{quoteSearch}”.
                  </Text>
                </View>
              )}
            </>
          ) : (
            <Pressable
              onPress={() => router.push('/(tabs)/shelf')}
              style={[
                styles.emptyQuotesCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.emptyQuotesTitle, { color: colors.textPrimary }]}>
                Your Quotes Jar is Waiting
              </Text>
              <Text style={[styles.emptyQuotesText, { color: colors.textSecondary }]}>
                Add a favorite line when logging a book or film on your Media Shelf to build a
                timeless collection here.
              </Text>
            </Pressable>
          )}
        </View>

        {/* C. Security & App Lock Settings */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleRow}>
              <Lock size={17} color={colors.sage} strokeWidth={2.1} />
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Security & App Lock
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: hasPin ? colors.sageSoft : colors.surfaceMuted,
                  borderColor: hasPin ? colors.sage : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: hasPin ? colors.sage : colors.textMuted },
                ]}
              >
                {hasPin ? 'Protected' : 'Off'}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.settingsCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {!hasPin ? (
              <Pressable
                onPress={() => openPinModal('create')}
                style={({ pressed }) => [
                  styles.settingRow,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <View style={styles.settingLeft}>
                  <View style={[styles.settingIconBox, { backgroundColor: colors.sageSoft }]}>
                    <ShieldCheck size={18} color={colors.sage} />
                  </View>
                  <View style={styles.settingTextCol}>
                    <Text style={[styles.settingTitle, { color: colors.textPrimary }]}>
                      Enable 4-Digit PIN Lock
                    </Text>
                    <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                      Require a PIN or biometrics when opening EchoLog
                    </Text>
                  </View>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </Pressable>
            ) : (
              <>
                {/* Change PIN */}
                <Pressable
                  onPress={() => openPinModal('change')}
                  style={({ pressed }) => [
                    styles.settingRow,
                    styles.settingRowBorder,
                    { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 },
                  ]}
                >
                  <View style={styles.settingLeft}>
                    <View style={[styles.settingIconBox, { backgroundColor: colors.sageSoft }]}>
                      <KeyRound size={17} color={colors.sage} />
                    </View>
                    <View style={styles.settingTextCol}>
                      <Text style={[styles.settingTitle, { color: colors.textPrimary }]}>
                        Change 4-Digit PIN
                      </Text>
                      <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                        Stored encrypted in device secure storage
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={18} color={colors.textMuted} />
                </Pressable>

                {/* Biometric Unlock Toggle (shown when hardware & enrollment available) */}
                {biometricsAvailable ? (
                  <View
                    style={[
                      styles.settingRow,
                      styles.settingRowBorder,
                      { borderBottomColor: colors.border },
                    ]}
                  >
                    <View style={styles.settingLeft}>
                      <View style={[styles.settingIconBox, { backgroundColor: colors.sageSoft }]}>
                        <Fingerprint size={18} color={colors.sage} />
                      </View>
                      <View style={styles.settingTextCol}>
                        <Text style={[styles.settingTitle, { color: colors.textPrimary }]}>
                          Unlock with {biometricLabel}
                        </Text>
                        <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                          Fast biometric unlock alongside your PIN
                        </Text>
                      </View>
                    </View>
                    <Switch
                      value={biometricsEnabled}
                      onValueChange={toggleBiometrics}
                      trackColor={{ false: colors.border, true: colors.sage }}
                      thumbColor="#FFFFFF"
                    />
                  </View>
                ) : null}

                {/* Lock App Now Test Button */}
                <Pressable
                  onPress={lockNow}
                  style={({ pressed }) => [
                    styles.settingRow,
                    styles.settingRowBorder,
                    { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 },
                  ]}
                >
                  <View style={styles.settingLeft}>
                    <View
                      style={[styles.settingIconBox, { backgroundColor: colors.terracottaSoft }]}
                    >
                      <Lock size={17} color={colors.terracotta} />
                    </View>
                    <View style={styles.settingTextCol}>
                      <Text style={[styles.settingTitle, { color: colors.textPrimary }]}>
                        Lock App Now
                      </Text>
                      <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                        Immediately display the Lock Screen overlay
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={18} color={colors.textMuted} />
                </Pressable>

                {/* Disable PIN */}
                <Pressable
                  onPress={() => openPinModal('disable')}
                  style={({ pressed }) => [
                    styles.settingRow,
                    { opacity: pressed ? 0.7 : 1 },
                  ]}
                >
                  <View style={styles.settingLeft}>
                    <View style={[styles.settingIconBox, { backgroundColor: colors.dangerSoft }]}>
                      <ShieldOff size={17} color={colors.danger} />
                    </View>
                    <View style={styles.settingTextCol}>
                      <Text style={[styles.settingTitle, { color: colors.danger }]}>
                        Disable PIN Lock
                      </Text>
                      <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                        Turn off passcode protection on launch
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={18} color={colors.textMuted} />
                </Pressable>
              </>
            )}
          </View>
        </View>
      </ScrollView>

      <PinSetupModal
        visible={pinModalVisible}
        mode={pinModalMode}
        onClose={() => setPinModalVisible(false)}
        onSavePin={handleSavePin}
        onDisablePin={handleDisablePin}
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
    paddingBottom: 42,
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
  yearRow: {
    gap: 8,
    paddingRight: 8,
  },
  yearPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  yearPillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  bentoCard: {
    width: '48.3%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
  },
  bentoIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  bentoValue: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
    marginBottom: 2,
  },
  bentoTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  bentoMeta: {
    fontSize: 12,
    marginTop: 3,
  },
  pulseStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  pulseItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  pulseDivider: {
    width: 1,
    height: 18,
    marginHorizontal: 8,
  },
  pulseText: {
    fontSize: 12,
    fontWeight: '500',
  },
  pulseStrong: {
    fontWeight: '700',
  },
  sectionBlock: {
    gap: 10,
    marginTop: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  sectionMeta: {
    fontSize: 12,
    fontWeight: '600',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 2,
  },
  quotesList: {
    gap: 10,
  },
  quoteCard: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  quoteAccentBar: {
    width: 4,
  },
  quoteInner: {
    flex: 1,
    padding: 15,
    gap: 12,
  },
  quoteBody: {
    fontSize: 15,
    lineHeight: 23,
    fontStyle: 'italic',
  },
  quoteFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  quoteAttributionCol: {
    flex: 1,
  },
  quoteTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  quoteCreator: {
    fontSize: 11,
    marginTop: 1,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  shareBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
  emptyQuotesCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    gap: 6,
  },
  emptyQuotesTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyQuotesText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  settingsCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  settingRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  settingIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTextCol: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  settingDesc: {
    fontSize: 12,
    marginTop: 2,
  },
});
