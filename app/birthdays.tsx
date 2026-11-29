import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { ChevronLeft, Pencil, Plus, Trash2 } from 'lucide-react-native';

import { BirthdayEditorModal } from '@/components/BirthdayEditorModal';
import { PixelCompanion } from '@/components/PixelArt';
import { PixelPartyHat } from '@/components/PixelPartyHat';
import { useCompanion } from '@/context/CompanionContext';
import {
  createBirthday,
  deleteBirthday,
  getBirthdays,
  updateBirthday,
} from '@/db/database';
import { useAppTheme } from '@/theme';
import type { Birthday, CreateBirthdayInput } from '@/types';
import { formatShortBirthdayDate, getDaysUntilBirthday } from '@/utils/birthdays';

export default function BirthdaysScreen() {
  const { colors, fontPixel } = useAppTheme();
  const { avatar } = useCompanion();

  const [birthdays, setBirthdays] = useState<Birthday[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingBirthday, setEditingBirthday] = useState<Birthday | null>(null);

  const loadBirthdays = useCallback(async () => {
    const list = await getBirthdays();
    setBirthdays(list);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadBirthdays();
    }, [loadBirthdays])
  );

  const handleOpenAdd = () => {
    setEditingBirthday(null);
    setModalVisible(true);
  };

  const handleOpenEdit = (b: Birthday) => {
    setEditingBirthday(b);
    setModalVisible(true);
  };

  const handleSaveBirthday = async (input: CreateBirthdayInput, editingId?: number) => {
    if (editingId !== undefined) {
      await updateBirthday(editingId, input);
    } else {
      await createBirthday(input);
    }
    await loadBirthdays();
  };

  const handleDeleteBirthday = async (id: number) => {
    await deleteBirthday(id);
    setBirthdays((prev) => prev.filter((b) => b.id !== id));
  };

  const confirmDelete = (b: Birthday) => {
    Alert.alert('Delete Birthday', `Remove ${b.person_name}'s birthday?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => handleDeleteBirthday(b.id),
      },
    ]);
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      {/* Top Pixel Header Bar with Back Button */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: colors.surface, borderBottomColor: colors.pixelBorder },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={[
            styles.backBtn,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.pixelBorder },
          ]}
          accessibilityLabel="Go back"
        >
          <ChevronLeft size={18} color={colors.textPrimary} strokeWidth={2.5} />
        </Pressable>

        <View style={styles.topBarCenter}>
          <PixelPartyHat size={20} />
          <Text style={[styles.topBarTitle, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
            BIRTHDAYS
          </Text>
        </View>

        <Pressable
          onPress={handleOpenAdd}
          hitSlop={8}
          style={[
            styles.topAddBtn,
            { backgroundColor: colors.primary, borderColor: colors.pixelBorder },
          ]}
          accessibilityLabel="Add birthday"
        >
          <Plus size={18} color={colors.primaryText} strokeWidth={2.6} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Summary Banner + Add Button */}
        <View
          style={[
            styles.summaryBanner,
            { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
          ]}
        >
          <View style={styles.summaryTextWrap}>
            <Text style={[styles.summaryKicker, { color: colors.textMutedOnLight, fontFamily: fontPixel }]}>
              RECURRING ANNUALLY · JAN → DEC
            </Text>
            <Text style={[styles.summaryTitle, { color: colors.textOnLight, fontFamily: fontPixel }]}>
              {birthdays.length} {birthdays.length === 1 ? 'BIRTHDAY SAVED' : 'BIRTHDAYS SAVED'}
            </Text>
          </View>

          <Pressable
            onPress={handleOpenAdd}
            style={({ pressed }) => [
              styles.addBannerBtn,
              {
                backgroundColor: colors.primary,
                borderColor: colors.pixelBorder,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Plus size={14} color={colors.primaryText} strokeWidth={2.8} />
            <Text
              style={[styles.addBannerBtnText, { color: colors.primaryText, fontFamily: fontPixel }]}
            >
              Add Birthday
            </Text>
          </Pressable>
        </View>

        {/* Chronological Birthday List */}
        {birthdays.length > 0 ? (
          <View style={styles.listColumn}>
            {birthdays.map((b) => {
              const daysUntil = getDaysUntilBirthday(b.birth_month, b.birth_day);
              const isToday = daysUntil === 0;
              const isUpcomingSoon = daysUntil > 0 && daysUntil <= 7;
              const shortDate = formatShortBirthdayDate(b.birth_month, b.birth_day);

              return (
                <View
                  key={b.id}
                  style={[
                    styles.birthdayCard,
                    {
                      backgroundColor: isToday ? colors.surfaceLight : colors.surface,
                      borderColor: isToday ? colors.accentGold : colors.pixelBorder,
                    },
                  ]}
                >
                  <View style={styles.cardLeft}>
                    <View
                      style={[
                        styles.dateBadge,
                        {
                          backgroundColor: isToday
                            ? colors.primary
                            : isUpcomingSoon
                              ? colors.accentGold
                              : colors.surfaceElevated,
                          borderColor: colors.pixelBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dateBadgeText,
                          {
                            color: isUpcomingSoon
                              ? colors.textOnLight
                              : isToday
                                ? colors.primaryText
                                : colors.textPrimary,
                            fontFamily: fontPixel,
                          },
                        ]}
                      >
                        {shortDate}
                      </Text>
                    </View>

                    <View style={styles.cardInfo}>
                      <View style={styles.nameRow}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.personName,
                            {
                              color: isToday ? colors.textOnLight : colors.textPrimary,
                              fontFamily: fontPixel,
                            },
                          ]}
                        >
                          {b.person_name}
                        </Text>

                        {isToday ? (
                          <View
                            style={[
                              styles.soonBadge,
                              { backgroundColor: colors.accentGold, borderColor: colors.pixelBorder },
                            ]}
                          >
                            <Text
                              style={[
                                styles.soonBadgeText,
                                { color: colors.textOnLight, fontFamily: fontPixel },
                              ]}
                            >
                              TODAY!
                            </Text>
                          </View>
                        ) : isUpcomingSoon ? (
                          <View
                            style={[
                              styles.soonBadge,
                              { backgroundColor: colors.accent, borderColor: colors.pixelBorder },
                            ]}
                          >
                            <Text
                              style={[
                                styles.soonBadgeText,
                                { color: colors.textOnLight, fontFamily: fontPixel },
                              ]}
                            >
                              {daysUntil === 1 ? 'TOMORROW' : `IN ${daysUntil}D`}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <Text
                        style={[
                          styles.metaText,
                          { color: isToday ? colors.textMutedOnLight : colors.textSecondary },
                        ]}
                      >
                        {shortDate}
                        {b.birth_year ? ` · Born ${b.birth_year}` : ''} · Party hat on calendar
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardActions}>
                    <Pressable
                      onPress={() => handleOpenEdit(b)}
                      hitSlop={8}
                      style={[
                        styles.miniActionBtn,
                        {
                          backgroundColor: isToday ? colors.surface : colors.surfaceElevated,
                          borderColor: colors.pixelBorder,
                        },
                      ]}
                      accessibilityLabel={`Edit ${b.person_name}'s birthday`}
                    >
                      <Pencil size={13} color={colors.textSecondary} />
                    </Pressable>

                    <Pressable
                      onPress={() => confirmDelete(b)}
                      hitSlop={8}
                      style={[
                        styles.miniActionBtn,
                        { backgroundColor: colors.dangerSoft, borderColor: colors.pixelBorder },
                      ]}
                      accessibilityLabel={`Delete ${b.person_name}'s birthday`}
                    >
                      <Trash2 size={13} color={colors.danger} />
                    </Pressable>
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
            <Text style={[styles.emptyTitle, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              NO BIRTHDAYS YET
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Add friends & family birthdays to display recurring tilted party hats on your calendar
              every year.
            </Text>
            <Pressable
              onPress={handleOpenAdd}
              style={[
                styles.emptyCtaBtn,
                { backgroundColor: colors.primary, borderColor: colors.pixelBorder },
              ]}
            >
              <Plus size={16} color={colors.primaryText} strokeWidth={2.6} />
              <Text
                style={[styles.emptyCtaText, { color: colors.primaryText, fontFamily: fontPixel }]}
              >
                Add First Birthday
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <BirthdayEditorModal
        visible={modalVisible}
        existingBirthday={editingBirthday}
        onClose={() => setModalVisible(false)}
        onSave={handleSaveBirthday}
        onDelete={handleDeleteBirthday}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 3,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  topAddBtn: {
    width: 36,
    height: 36,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 38,
    gap: 14,
  },
  summaryBanner: {
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 5,
    padding: 14,
    gap: 12,
  },
  summaryTextWrap: { gap: 2 },
  summaryKicker: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2 },
  summaryTitle: { fontSize: 16, fontWeight: '700', letterSpacing: 0.6 },
  addBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  addBannerBtnText: { fontSize: 13, fontWeight: '700' },
  listColumn: { gap: 10 },
  birthdayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 12,
    gap: 10,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },
  dateBadge: {
    minWidth: 66,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
  },
  dateBadgeText: { fontSize: 11, fontWeight: '700' },
  cardInfo: { flex: 1, gap: 3 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  personName: { fontSize: 14, fontWeight: '700', flexShrink: 1 },
  soonBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  soonBadgeText: { fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  metaText: { fontSize: 11 },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  miniActionBtn: {
    width: 30,
    height: 30,
    borderRadius: 5,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', letterSpacing: 1 },
  emptySubtitle: { fontSize: 13, textAlign: 'center', lineHeight: 20, maxWidth: 265 },
  emptyCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    marginTop: 6,
  },
  emptyCtaText: { fontSize: 13, fontWeight: '700' },
});
