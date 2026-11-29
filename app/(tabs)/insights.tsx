import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import {
  BookMarked,
  BookOpenText,
  Check,
  CheckSquare,
  ChevronRight,
  Fingerprint,
  Flame,
  KeyRound,
  Lock,
  Palette,
  Quote,
  ShieldCheck,
  ShieldOff,
  Sparkles,
} from 'lucide-react-native';

import { useAppLock } from '@/components/LockScreen';
import { PinSetupModal, type PinModalMode } from '@/components/PinSetupModal';
import { PixelCompanion } from '@/components/PixelArt';
import { PixelPartyHat } from '@/components/PixelPartyHat';
import { useCompanion } from '@/context/CompanionContext';
import {
  getAvailableActivityYears,
  getBirthdays,
  getSavedQuotes,
  getYearInReviewStats,
} from '@/db/database';
import { THEME_PALETTES, useAppTheme } from '@/theme';
import {
  COMPANION_AVATARS,
  type Birthday,
  type DailyQuote,
  type YearInReviewStats,
} from '@/types';
import { formatShortBirthdayDate, getNextUpcomingBirthday } from '@/utils/birthdays';

const EMPTY_STATS = (year: number): YearInReviewStats => ({
  year,
  totalJournalEntries: 0,
  totalCompletedTodos: 0,
  totalAchievements: 0,
  averageMood: null,
  booksRead: 0,
  moviesAndSeriesWatched: 0,
  placesVisited: 0,
  totalHabitCheckIns: 0,
  topHabitStreak: null,
  quotesCount: 0,
  categoryBreakdown: {},
});

export default function InsightsScreen() {
  const { colors, fontPixel, themeId, palette, selectTheme } = useAppTheme();
  const { avatar, selectAvatar } = useCompanion();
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
  const [birthdays, setBirthdays] = useState<Birthday[]>([]);

  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<PinModalMode>('create');

  const loadInsightsData = useCallback(async (targetYear: number) => {
    const [years, yearStats, savedQuotes, savedBirthdays] = await Promise.all([
      getAvailableActivityYears(),
      getYearInReviewStats(targetYear),
      getSavedQuotes(),
      getBirthdays(),
    ]);
    setAvailableYears(years);
    setStats(yearStats);
    setQuotes(savedQuotes);
    setBirthdays(savedBirthdays);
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

  const birthdaySubtitle = useMemo(() => {
    if (birthdays.length === 0) {
      return 'Manage recurring birthdays';
    }
    const next = getNextUpcomingBirthday(birthdays);
    if (!next) {
      return `${birthdays.length} saved`;
    }
    const dateStr = formatShortBirthdayDate(next.birthday.birth_month, next.birthday.birth_day);
    if (next.daysUntil === 0) {
      return `${birthdays.length} saved • Today: ${next.birthday.person_name}!`;
    }
    return `${birthdays.length} saved • Next: ${next.birthday.person_name} (${dateStr})`;
  }, [birthdays]);

  const quotesSubtitle = useMemo(() => {
    if (quotes.length === 0) {
      return 'Save favorite passages from your books';
    }
    return quotes.length === 1
      ? '1 saved quote from your books'
      : `${quotes.length} saved quotes from your books`;
  }, [quotes.length]);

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

  const totalLogbookCount = stats.booksRead + stats.moviesAndSeriesWatched + stats.placesVisited;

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
            <PixelCompanion avatar={avatar} variant="badge" size={38} />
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
                    {
                      color: active ? colors.primaryText : colors.textSecondary,
                      fontFamily: fontPixel,
                    },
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
              <BookOpenText size={17} color={colors.primaryText} strokeWidth={2.2} />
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
              {totalLogbookCount}
            </Text>
            <Text style={[styles.bentoTitle, { color: colors.textPrimary, fontFamily: fontPixel }]}>
              Logbook
            </Text>
            <Text numberOfLines={1} style={[styles.bentoMeta, { color: colors.textSecondary }]}>
              {stats.booksRead}B · {stats.moviesAndSeriesWatched}M · {stats.placesVisited}P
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

        {/* Compact Clickable Birthdays Navigation Card -> Opens /birthdays */}
        <Pressable
          onPress={() => router.push('/birthdays')}
          style={({ pressed }) => [
            styles.birthdayNavCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.pixelBorder,
              opacity: pressed ? 0.88 : 1,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Open Birthdays screen"
        >
          <View style={styles.birthdayNavLeft}>
            <View
              style={[
                styles.birthdayNavIconBox,
                { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
              ]}
            >
              <PixelPartyHat size={22} />
            </View>
            <View style={styles.birthdayNavTextCol}>
              <Text
                style={[
                  styles.birthdayNavTitle,
                  { color: colors.surfaceLight, fontFamily: fontPixel },
                ]}
              >
                Birthdays
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.birthdayNavSubtitle, { color: colors.textSecondary }]}
              >
                {birthdaySubtitle}
              </Text>
            </View>
          </View>

          <ChevronRight size={19} color={colors.accent} strokeWidth={2.4} />
        </Pressable>

        {/* Compact Clickable Quotes Navigation Card -> Opens /quotes */}
        <Pressable
          onPress={() => router.push('/quotes')}
          style={({ pressed }) => [
            styles.birthdayNavCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.pixelBorder,
              opacity: pressed ? 0.88 : 1,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Open Quotes screen"
        >
          <View style={styles.birthdayNavLeft}>
            <View
              style={[
                styles.birthdayNavIconBox,
                { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
              ]}
            >
              <Quote size={20} color={colors.textOnLight} strokeWidth={2.4} />
            </View>
            <View style={styles.birthdayNavTextCol}>
              <Text
                style={[
                  styles.birthdayNavTitle,
                  { color: colors.surfaceLight, fontFamily: fontPixel },
                ]}
              >
                Quotes
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.birthdayNavSubtitle, { color: colors.textSecondary }]}
              >
                {quotesSubtitle}
              </Text>
            </View>
          </View>

          <ChevronRight size={19} color={colors.accent} strokeWidth={2.4} />
        </Pressable>

        {/* Companion Avatar Selector (6 Pixel Animals) */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleRow}>
              <PixelCompanion avatar={avatar} variant="badge" size={20} />
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.textOnBackground, fontFamily: fontPixel },
                ]}
              >
                PIXEL COMPANION
              </Text>
            </View>
            <Text
              style={[
                styles.sectionMeta,
                { color: colors.textMutedOnBackground, fontFamily: fontPixel },
              ]}
            >
              {avatar.toUpperCase()}
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.avatarStrip}
          >
            {COMPANION_AVATARS.map((item) => {
              const selected = avatar === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => selectAvatar(item.id)}
                  style={[
                    styles.avatarCard,
                    {
                      backgroundColor: selected ? colors.surfaceLight : colors.surface,
                      borderColor: colors.pixelBorder,
                    },
                  ]}
                >
                  {selected ? (
                    <View
                      style={[
                        styles.avatarSelectedCheck,
                        { backgroundColor: colors.primary, borderColor: colors.pixelBorder },
                      ]}
                    >
                      <Check size={9} color={colors.primaryText} strokeWidth={3} />
                    </View>
                  ) : null}
                  <PixelCompanion avatar={item.id} variant="sitting" size={48} />
                  <Text
                    style={[
                      styles.avatarCardLabel,
                      {
                        color: selected ? colors.textOnLight : colors.textPrimary,
                        fontFamily: fontPixel,
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Theme Palette Selector (8 Soft Retro Color Themes) */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleRow}>
              <Palette size={16} color={colors.textOnBackground} strokeWidth={2.2} />
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.textOnBackground, fontFamily: fontPixel },
                ]}
              >
                THEME PALETTE
              </Text>
            </View>
            <Text
              style={[
                styles.sectionMeta,
                { color: colors.textMutedOnBackground, fontFamily: fontPixel },
              ]}
            >
              {palette.name.toUpperCase()}
            </Text>
          </View>

          <View
            style={[
              styles.themePaletteCard,
              { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
            ]}
          >
            <View style={styles.themeSwatchGrid}>
              {THEME_PALETTES.map((item) => {
                const selected = themeId === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => selectTheme(item.id)}
                    style={({ pressed }) => [
                      styles.themeSwatchTile,
                      {
                        backgroundColor: selected ? colors.surfaceLight : colors.surfaceElevated,
                        borderColor: colors.pixelBorder,
                        opacity: pressed ? 0.86 : 1,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${item.name} theme`}
                  >
                    <View
                      style={[
                        styles.themeSwatchPreview,
                        {
                          backgroundColor: item.colors.background,
                          borderColor: colors.pixelBorder,
                        },
                      ]}
                    >
                      <View style={styles.themeSwatchBottomBar}>
                        <View
                          style={[
                            styles.themeSwatchHalf,
                            { backgroundColor: item.colors.surface },
                          ]}
                        />
                        <View
                          style={[
                            styles.themeSwatchHalf,
                            { backgroundColor: item.colors.surfaceLight },
                          ]}
                        />
                      </View>
                      {selected ? (
                        <View
                          style={[
                            styles.themeSelectedBadge,
                            {
                              backgroundColor: item.colors.primary,
                              borderColor: colors.pixelBorder,
                            },
                          ]}
                        >
                          <Check size={9} color={item.colors.primaryText} strokeWidth={3} />
                        </View>
                      ) : null}
                    </View>

                    <Text
                      numberOfLines={1}
                      style={[
                        styles.themeSwatchLabel,
                        {
                          color: selected ? colors.textOnLight : colors.textPrimary,
                          fontFamily: fontPixel,
                        },
                      ]}
                    >
                      {item.shortName}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Security & App Lock Settings */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleRow}>
              <Lock size={16} color={colors.textOnBackground} strokeWidth={2.2} />
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.textOnBackground, fontFamily: fontPixel },
                ]}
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
                  {
                    color: hasPin ? colors.primaryText : colors.textSecondary,
                    fontFamily: fontPixel,
                  },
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
                  <ShieldCheck size={16} color={colors.primaryText} />
                  <Text
                    style={[
                      styles.retroFullBtnText,
                      { color: colors.primaryText, fontFamily: fontPixel },
                    ]}
                  >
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
                      thumbColor={colors.surfaceLight}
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
                    <Lock size={15} color={colors.primaryText} />
                    <Text
                      style={[
                        styles.retroFullBtnText,
                        { color: colors.primaryText, fontFamily: fontPixel },
                      ]}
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
  birthdayNavCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 5,
    paddingHorizontal: 13,
    paddingVertical: 12,
    gap: 10,
  },
  birthdayNavLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  birthdayNavIconBox: {
    width: 40,
    height: 40,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  birthdayNavTextCol: { flex: 1 },
  birthdayNavTitle: { fontSize: 14, fontWeight: '700', letterSpacing: 0.6 },
  birthdayNavSubtitle: { fontSize: 12, marginTop: 2 },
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
  avatarStrip: { gap: 10, paddingRight: 8 },
  avatarCard: {
    width: 92,
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 5,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
    position: 'relative',
  },
  avatarSelectedCheck: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCardLabel: { fontSize: 11, fontWeight: '700' },
  themePaletteCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 10,
  },
  themeSwatchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 9,
  },
  themeSwatchTile: {
    width: '23.5%',
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: 6,
    alignItems: 'center',
    gap: 5,
  },
  themeSwatchPreview: {
    width: '100%',
    aspectRatio: 1.15,
    borderRadius: 4,
    borderWidth: 2,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  themeSwatchBottomBar: {
    flexDirection: 'row',
    height: '34%',
    width: '100%',
  },
  themeSwatchHalf: {
    flex: 1,
  },
  themeSelectedBadge: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeSwatchLabel: {
    fontSize: 9,
    fontWeight: '700',
    textAlign: 'center',
  },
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
