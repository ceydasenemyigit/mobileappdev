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
import { PixelCat } from '@/components/PixelArt';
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
  const { colors, fontPixel } = useAppTheme();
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

  const loadInsightsData = useCallback(async (targetYear: number) => {
    const [years, yearStats, savedQuotes] = await Promise.all([
      getAvailableActivityYears(),
      getYearInReviewStats(targetYear),
      getSavedQuotes(),
    ]);
    setAvailableYears(years);
    setStats(yearStats);
    setQuotes(savedQuotes);
  }, []);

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
        item.creator.toLowerCase().includes(query) ||
        (item.page_number?.toLowerCase().includes(query) ?? false)
    );
  }, [quoteSearch, quotes]);

  const formatPageBadge = (page: string) => {
    const trimmed = page.trim();
    return /^p\.?\s*/i.test(trimmed) ? trimmed : `p. ${trimmed}`;
  };

  const handleShareQuote = async (item: DailyQuote) => {
    try {
      const pageSuffix = item.page_number ? ` (${formatPageBadge(item.page_number)})` : '';
      await Share.share({
        message: `“${item.quote}”\n— ${item.title}, ${item.creator}${pageSuffix}`,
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
        {/* Pixel Title Banner */}
        <View
          style={[
            styles.titleBanner,
            { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
          ]}
        >
          <View style={styles.bannerLeft}>
            <PixelCat variant="badge" size={38} />
            <View>
              <Text style={[styles.kicker, { color: colors.textMutedOnLight, fontFamily: fontPixel }]}>
                ADVENTURE LOG
              </Text>
              <Text style={[styles.title, { color: colors.textOnLight, fontFamily: fontPixel }]}>
                YEAR IN REVIEW
              </Text>
            </View>
          </View>
        </View>

        {/* Year Selector */}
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
                  styles.yearChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: colors.pixelBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.yearChipText,
                    { color: active ? '#FFFFFF' : colors.textSecondary, fontFamily: fontPixel },
                  ]}
                >
                  {yr}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* 2x2 Pixel Bento Grid */}
        <View style={styles.bentoGrid}>
          <View
            style={[
              styles.bentoCard,
              { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
            ]}
          >
            <View
              style={[
                styles.bentoIconBox,
                { backgroundColor: colors.primary, borderColor: colors.pixelBorder },
              ]}
            >
              <BookOpenText size={17} color="#FFFFFF" strokeWidth={2.2} />
            </View>
            <Text style={[styles.bentoValue, { color: colors.textOnLight, fontFamily: fontPixel }]}>
              {stats.totalJournalEntries}
            </Text>
            <Text style={[styles.bentoTitle, { color: colors.textOnLight, fontFamily: fontPixel }]}>
              Entries
            </Text>
            <Text style={[styles.bentoMeta, { color: colors.textMutedOnLight }]}>
              {stats.averageMood !== null
                ? `Avg mood ${stats.averageMood}/5`
                : `Logged in ${selectedYear}`}
            </Text>
          </View>

          <View
            style={[
              styles.bentoCard,
              { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
            ]}
          >
            <View
              style={[
                styles.bentoIconBox,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.pixelBorder },
              ]}
            >
              <CheckSquare size={17} color={colors.accent} strokeWidth={2.2} />
            </View>
            <Text style={[styles.bentoValue, { color: colors.textPrimary, fontFamily: fontPixel }]}>
              {stats.totalCompletedTodos}
            </Text>
            <Text style={[styles.bentoTitle, { color: colors.textPrimary, fontFamily: fontPixel }]}>
              Tasks Done
            </Text>
            <Text style={[styles.bentoMeta, { color: colors.textSecondary }]}>
              Checked in {selectedYear}
            </Text>
          </View>

          <View
            style={[
              styles.bentoCard,
              { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
            ]}
          >
            <View
              style={[
                styles.bentoIconBox,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.pixelBorder },
              ]}
            >
              <BookMarked size={17} color={colors.accentGold} strokeWidth={2.2} />
            </View>
            <Text style={[styles.bentoValue, { color: colors.textPrimary, fontFamily: fontPixel }]}>
              {totalMediaCount}
            </Text>
            <Text style={[styles.bentoTitle, { color: colors.textPrimary, fontFamily: fontPixel }]}>
              Media Shelf
            </Text>
            <Text style={[styles.bentoMeta, { color: colors.textSecondary }]}>
              {stats.booksRead} books · {stats.moviesAndSeriesWatched} screen
            </Text>
          </View>

          <View
            style={[
              styles.bentoCard,
              { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
            ]}
          >
            <View
              style={[
                styles.bentoIconBox,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <Flame size={17} color={colors.accentGold} strokeWidth={2.2} />
            </View>
            <Text style={[styles.bentoValue, { color: colors.textOnLight, fontFamily: fontPixel }]}>
              {stats.topHabitStreak ? `${stats.topHabitStreak.streak}d` : '0d'}
            </Text>
            <Text style={[styles.bentoTitle, { color: colors.textOnLight, fontFamily: fontPixel }]}>
              Best Streak
            </Text>
            <Text numberOfLines={1} style={[styles.bentoMeta, { color: colors.textMutedOnLight }]}>
              {stats.topHabitStreak ? stats.topHabitStreak.habitName : 'Log habits to track'}
            </Text>
          </View>
        </View>

        {/* Annual Activity Pulse */}
        <View
          style={[
            styles.pulseStrip,
            { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
          ]}
        >
          <View style={styles.pulseItem}>
            <Sparkles size={14} color={colors.accent} strokeWidth={2.2} />
            <Text style={[styles.pulseText, { color: colors.textSecondary, fontFamily: fontPixel }]}>
              {stats.totalHabitCheckIns} check-ins
            </Text>
          </View>
          <View style={[styles.pulseDivider, { backgroundColor: colors.surfaceElevated }]} />
          <View style={styles.pulseItem}>
            <Quote size={13} color={colors.accentGold} strokeWidth={2.2} />
            <Text style={[styles.pulseText, { color: colors.textSecondary, fontFamily: fontPixel }]}>
              {stats.quotesCount} quotes
            </Text>
          </View>
        </View>

        {/* Quotes Jar */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleRow}>
              <Quote size={16} color={colors.accentGold} strokeWidth={2.2} />
              <Text
                style={[styles.sectionTitle, { color: colors.surfaceLight, fontFamily: fontPixel }]}
              >
                QUOTES JAR
              </Text>
            </View>
            <Text style={[styles.sectionMeta, { color: colors.accent, fontFamily: fontPixel }]}>
              {quotes.length} SAVED
            </Text>
          </View>

          {quotes.length > 0 ? (
            <>
              <View
                style={[
                  styles.searchBar,
                  { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                ]}
              >
                <Search size={15} color={colors.textSecondary} />
                <TextInput
                  value={quoteSearch}
                  onChangeText={setQuoteSearch}
                  placeholder="Search quotes, titles, authors..."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.searchInput, { color: colors.textPrimary }]}
                />
                {quoteSearch.length > 0 ? (
                  <Pressable onPress={() => setQuoteSearch('')} hitSlop={8}>
                    <X size={15} color={colors.textSecondary} />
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
                        { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
                      ]}
                    >
                      <Text style={[styles.quoteBody, { color: colors.textOnLight }]}>
                        “{item.quote}”
                      </Text>

                      <View style={styles.quoteFooter}>
                        <View style={styles.quoteAttributionCol}>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.quoteTitle,
                              { color: colors.textOnLight, fontFamily: fontPixel },
                            ]}
                          >
                            {item.title}
                          </Text>
                          <View style={styles.quoteMetaSubRow}>
                            <Text
                              numberOfLines={1}
                              style={[styles.quoteCreator, { color: colors.textMutedOnLight }]}
                            >
                              {item.creator} · {item.type.toUpperCase()}
                            </Text>
                            {item.page_number ? (
                              <View
                                style={[
                                  styles.quotePageBadge,
                                  {
                                    backgroundColor: colors.surface,
                                    borderColor: colors.pixelBorder,
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.quotePageBadgeText,
                                    { color: colors.accent, fontFamily: fontPixel },
                                  ]}
                                >
                                  {formatPageBadge(item.page_number)}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        </View>

                        <Pressable
                          onPress={() => handleShareQuote(item)}
                          hitSlop={8}
                          style={[
                            styles.shareBtn,
                            { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                          ]}
                        >
                          <Share2 size={12} color={colors.textPrimary} />
                          <Text
                            style={[
                              styles.shareBtnText,
                              { color: colors.textPrimary, fontFamily: fontPixel },
                            ]}
                          >
                            Share
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <View
                  style={[
                    styles.emptyQuotesCard,
                    { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                  ]}
                >
                  <Text style={[styles.emptyQuotesText, { color: colors.textSecondary }]}>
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
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <Text
                style={[
                  styles.emptyQuotesTitle,
                  { color: colors.surfaceLight, fontFamily: fontPixel },
                ]}
              >
                QUOTES JAR IS EMPTY
              </Text>
              <Text style={[styles.emptyQuotesText, { color: colors.textSecondary }]}>
                Save a favorite line on your Media Shelf to collect it here.
              </Text>
            </Pressable>
          )}
        </View>

        {/* Security & App Lock Settings */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleRow}>
              <Lock size={16} color={colors.accent} strokeWidth={2.2} />
              <Text
                style={[styles.sectionTitle, { color: colors.surfaceLight, fontFamily: fontPixel }]}
              >
                SECURITY & LOCK
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: hasPin ? colors.primary : colors.surface,
                  borderColor: colors.pixelBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: hasPin ? '#FFFFFF' : colors.textSecondary, fontFamily: fontPixel },
                ]}
              >
                {hasPin ? 'LOCKED' : 'OFF'}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.settingsCard,
              { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
            ]}
          >
            {!hasPin ? (
              <View style={styles.enablePinBox}>
                <Text style={[styles.enablePinDesc, { color: colors.textSecondary }]}>
                  Protect your DailyDiary entries with a 4-digit passcode and biometrics stored
                  securely on your device.
                </Text>
                <Pressable
                  onPress={() => openPinModal('create')}
                  style={({ pressed }) => [
                    styles.retroFullBtn,
                    {
                      backgroundColor: colors.primary,
                      borderColor: colors.pixelBorder,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <ShieldCheck size={16} color="#FFFFFF" />
                  <Text style={[styles.retroFullBtnText, { color: '#FFFFFF', fontFamily: fontPixel }]}>
                    Enable 4-Digit PIN
                  </Text>
                </Pressable>
              </View>
            ) : (
              <>
                <Pressable
                  onPress={() => openPinModal('change')}
                  style={[
                    styles.settingRow,
                    styles.settingRowBorder,
                    { borderBottomColor: colors.surfaceElevated },
                  ]}
                >
                  <View style={styles.settingLeft}>
                    <View
                      style={[
                        styles.settingIconBox,
                        { backgroundColor: colors.surfaceElevated, borderColor: colors.pixelBorder },
                      ]}
                    >
                      <KeyRound size={16} color={colors.accent} />
                    </View>
                    <View style={styles.settingTextCol}>
                      <Text
                        style={[
                          styles.settingTitle,
                          { color: colors.textPrimary, fontFamily: fontPixel },
                        ]}
                      >
                        Change 4-Digit PIN
                      </Text>
                      <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                        Encrypted via device SecureStore
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={18} color={colors.textSecondary} />
                </Pressable>

                {biometricsAvailable ? (
                  <View
                    style={[
                      styles.settingRow,
                      styles.settingRowBorder,
                      { borderBottomColor: colors.surfaceElevated },
                    ]}
                  >
                    <View style={styles.settingLeft}>
                      <View
                        style={[
                          styles.settingIconBox,
                          {
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.pixelBorder,
                          },
                        ]}
                      >
                        <Fingerprint size={17} color={colors.accent} />
                      </View>
                      <View style={styles.settingTextCol}>
                        <Text
                          style={[
                            styles.settingTitle,
                            { color: colors.textPrimary, fontFamily: fontPixel },
                          ]}
                        >
                          {biometricLabel}
                        </Text>
                        <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                          Fast biometric unlock
                        </Text>
                      </View>
                    </View>
                    <Switch
                      value={biometricsEnabled}
                      onValueChange={toggleBiometrics}
                      trackColor={{ false: colors.surfaceElevated, true: colors.primary }}
                      thumbColor="#E8ECE8"
                    />
                  </View>
                ) : null}

                <Pressable
                  onPress={() => openPinModal('disable')}
                  style={[
                    styles.settingRow,
                    styles.settingRowBorder,
                    { borderBottomColor: colors.surfaceElevated },
                  ]}
                >
                  <View style={styles.settingLeft}>
                    <View
                      style={[
                        styles.settingIconBox,
                        { backgroundColor: colors.dangerSoft, borderColor: colors.pixelBorder },
                      ]}
                    >
                      <ShieldOff size={16} color={colors.danger} />
                    </View>
                    <View style={styles.settingTextCol}>
                      <Text
                        style={[
                          styles.settingTitle,
                          { color: colors.danger, fontFamily: fontPixel },
                        ]}
                      >
                        Disable PIN Lock
                      </Text>
                      <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                        Turn off passcode protection
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={18} color={colors.textSecondary} />
                </Pressable>

                <View style={styles.lockNowContainer}>
                  <Pressable
                    onPress={lockNow}
                    style={({ pressed }) => [
                      styles.retroFullBtn,
                      {
                        backgroundColor: colors.primary,
                        borderColor: colors.pixelBorder,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Lock size={15} color="#FFFFFF" />
                    <Text
                      style={[styles.retroFullBtnText, { color: '#FFFFFF', fontFamily: fontPixel }]}
                    >
                      Lock App Now
                    </Text>
                  </Pressable>
                </View>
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
  flex: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 42, gap: 14 },
  titleBanner: {
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 5,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  bannerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  kicker: { fontSize: 10, fontWeight: '700', letterSpacing: 1.5 },
  title: { fontSize: 18, fontWeight: '700', letterSpacing: 0.8 },
  yearRow: { gap: 8, paddingRight: 8 },
  yearChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  yearChipText: { fontSize: 12, fontWeight: '700' },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  bentoCard: {
    width: '48.3%',
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 14,
  },
  bentoIconBox: {
    width: 34,
    height: 34,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  bentoValue: { fontSize: 26, fontWeight: '700', marginBottom: 2 },
  bentoTitle: { fontSize: 12, fontWeight: '700' },
  bentoMeta: { fontSize: 11, marginTop: 3 },
  pulseStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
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
  pulseDivider: { width: 2, height: 18, marginHorizontal: 8 },
  pulseText: { fontSize: 11, fontWeight: '700' },
  sectionBlock: { gap: 10, marginTop: 2 },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: 14, fontWeight: '700', letterSpacing: 1.1 },
  sectionMeta: { fontSize: 11, fontWeight: '700' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 2 },
  quotesList: { gap: 10 },
  quoteCard: {
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 5,
    padding: 14,
    gap: 10,
  },
  quoteBody: { fontSize: 14, lineHeight: 22, fontStyle: 'italic' },
  quoteFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  quoteAttributionCol: { flex: 1 },
  quoteTitle: { fontSize: 12, fontWeight: '700' },
  quoteMetaSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
    flexWrap: 'wrap',
  },
  quoteCreator: { fontSize: 11 },
  quotePageBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  quotePageBadgeText: { fontSize: 9, fontWeight: '700' },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 2,
  },
  shareBtnText: { fontSize: 10, fontWeight: '700' },
  emptyQuotesCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: 18,
    alignItems: 'center',
    gap: 6,
  },
  emptyQuotesTitle: { fontSize: 13, fontWeight: '700', letterSpacing: 0.8 },
  emptyQuotesText: { fontSize: 13, textAlign: 'center', lineHeight: 20 },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 5,
    borderWidth: 2,
  },
  statusBadgeText: { fontSize: 10, fontWeight: '700' },
  settingsCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 5,
    overflow: 'hidden',
  },
  enablePinBox: { padding: 14, gap: 14 },
  enablePinDesc: { fontSize: 13, lineHeight: 20 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 10,
  },
  settingRowBorder: { borderBottomWidth: 1 },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  settingIconBox: {
    width: 34,
    height: 34,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTextCol: { flex: 1 },
  settingTitle: { fontSize: 13, fontWeight: '700' },
  settingDesc: { fontSize: 11, marginTop: 2 },
  lockNowContainer: { padding: 14 },
  retroFullBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  retroFullBtnText: { fontSize: 13, fontWeight: '700', letterSpacing: 0.5 },
});
