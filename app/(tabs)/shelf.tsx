import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { BookOpen, Film, Plus, Quote, Star } from 'lucide-react-native';

import { MediaCover } from '@/components/MediaCover';
import { MediaDetailModal } from '@/components/MediaDetailModal';
import { MediaEditorModal } from '@/components/MediaEditorModal';
import {
  createMediaItem,
  deleteMediaItem,
  getMediaItems,
  updateMediaItem,
} from '@/db/database';
import { useAppTheme } from '@/theme';
import type { CreateMediaItemInput, MediaItem, MediaType } from '@/types';

type ShelfSegment = 'book' | 'screen';

function formatShortMonthYear(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) {
    return dateStr;
  }
  const dt = new Date(year, month - 1, day);
  return dt.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export default function MediaShelfScreen() {
  const { colors } = useAppTheme();

  const [segment, setSegment] = useState<ShelfSegment>('book');
  const [selectedYear, setSelectedYear] = useState<string>('All');
  const [allItems, setAllItems] = useState<MediaItem[]>([]);

  const [editorVisible, setEditorVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null);
  const [detailItem, setDetailItem] = useState<MediaItem | null>(null);

  const loadItems = useCallback(async () => {
    const items = await getMediaItems('all');
    setAllItems(items);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadItems();
    }, [loadItems])
  );

  const booksCount = useMemo(
    () => allItems.filter((item) => item.type === 'book').length,
    [allItems]
  );
  const screenCount = useMemo(
    () => allItems.filter((item) => item.type === 'movie' || item.type === 'series').length,
    [allItems]
  );

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const yearSet = new Set<string>([String(currentYear), String(currentYear - 1)]);
    for (const item of allItems) {
      const yr = item.completed_date.slice(0, 4);
      if (/^\d{4}$/.test(yr)) {
        yearSet.add(yr);
      }
    }
    const sortedYears = Array.from(yearSet).sort((a, b) => Number(b) - Number(a));
    return ['All', ...sortedYears];
  }, [allItems]);

  const filteredItems = useMemo(() => {
    return allItems.filter((item) => {
      const matchesSegment =
        segment === 'book'
          ? item.type === 'book'
          : item.type === 'movie' || item.type === 'series';
      if (!matchesSegment) {
        return false;
      }
      if (selectedYear === 'All') {
        return true;
      }
      return item.completed_date.startsWith(`${selectedYear}-`);
    });
  }, [allItems, segment, selectedYear]);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setEditorVisible(true);
  };

  const handleOpenEdit = (item: MediaItem) => {
    setEditingItem(item);
    setEditorVisible(true);
  };

  const handleSaveItem = async (input: CreateMediaItemInput, editingId?: number) => {
    if (editingId !== undefined) {
      await updateMediaItem(editingId, input);
    } else {
      await createMediaItem(input);
    }
    await loadItems();
  };

  const handleDeleteItem = async (id: number) => {
    await deleteMediaItem(id);
    await loadItems();
  };

  const defaultMediaType: MediaType = segment === 'book' ? 'book' : 'movie';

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
          <Text style={[styles.kicker, { color: colors.textSecondary }]}>LIFE ARCHIVE</Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Media Shelf</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {booksCount} {booksCount === 1 ? 'book' : 'books'} · {screenCount}{' '}
            {screenCount === 1 ? 'film & series' : 'films & series'}
          </Text>
        </View>

        {/* Top Pill Segmented Control */}
        <View
          style={[
            styles.segmentedBar,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => setSegment('book')}
            style={[
              styles.segmentBtn,
              segment === 'book' && { backgroundColor: colors.espresso },
            ]}
          >
            <BookOpen
              size={15}
              color={segment === 'book' ? colors.espressoText : colors.textSecondary}
              strokeWidth={2.1}
            />
            <Text
              style={[
                styles.segmentText,
                { color: segment === 'book' ? colors.espressoText : colors.textSecondary },
              ]}
            >
              Books Read
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setSegment('screen')}
            style={[
              styles.segmentBtn,
              segment === 'screen' && { backgroundColor: colors.espresso },
            ]}
          >
            <Film
              size={15}
              color={segment === 'screen' ? colors.espressoText : colors.textSecondary}
              strokeWidth={2.1}
            />
            <Text
              style={[
                styles.segmentText,
                { color: segment === 'screen' ? colors.espressoText : colors.textSecondary },
              ]}
            >
              Movies & Series
            </Text>
          </Pressable>
        </View>

        {/* Year Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.yearRow}
        >
          {yearOptions.map((year) => {
            const active = selectedYear === year;
            return (
              <Pressable
                key={year}
                onPress={() => setSelectedYear(year)}
                style={[
                  styles.yearPill,
                  {
                    backgroundColor: active ? colors.espresso : colors.surface,
                    borderColor: active ? colors.espresso : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.yearPillText,
                    { color: active ? colors.espressoText : colors.textSecondary },
                  ]}
                >
                  {year}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Full-Width Pill Add CTA when items exist */}
        {filteredItems.length > 0 ? (
          <Pressable
            onPress={handleOpenAdd}
            style={({ pressed }) => [
              styles.primaryFullPillBtn,
              { backgroundColor: colors.espresso, opacity: pressed ? 0.88 : 1 },
            ]}
            accessibilityLabel="Add book or movie"
          >
            <Plus size={18} color={colors.espressoText} strokeWidth={2.4} />
            <Text style={[styles.primaryFullPillBtnText, { color: colors.espressoText }]}>
              {segment === 'book' ? 'Log a Book' : 'Log a Movie or Series'}
            </Text>
          </Pressable>
        ) : null}

        {/* 2-Column Square Rounded Media Grid */}
        {filteredItems.length > 0 ? (
          <View style={styles.grid}>
            {filteredItems.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => setDetailItem(item)}
                style={({ pressed }) => [
                  styles.mediaCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.9 : 1,
                  },
                ]}
              >
                <View style={[styles.coverFrame, { borderColor: colors.caramel }]}>
                  <MediaCover
                    coverUri={item.cover_uri}
                    title={item.title}
                    creator={item.creator}
                    type={item.type}
                    height={164}
                  />
                  {item.favorite_quote ? (
                    <View
                      style={[
                        styles.quoteBadge,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                      ]}
                    >
                      <Quote size={11} color={colors.espresso} strokeWidth={2.4} />
                    </View>
                  ) : null}
                </View>

                <View style={styles.cardMeta}>
                  <Text
                    numberOfLines={2}
                    style={[styles.cardTitle, { color: colors.textPrimary }]}
                  >
                    {item.title}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.cardCreator, { color: colors.textSecondary }]}
                  >
                    {item.creator}
                  </Text>

                  <View style={styles.cardFooterRow}>
                    <View style={styles.starsCluster}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          size={11}
                          color={n <= item.rating ? colors.espresso : colors.caramel}
                          fill={n <= item.rating ? colors.espresso : 'transparent'}
                        />
                      ))}
                    </View>
                    <Text style={[styles.cardDate, { color: colors.textSecondary }]}>
                      {formatShortMonthYear(item.completed_date)}
                    </Text>
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        ) : (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.emptyIconCircle, { backgroundColor: colors.caramelSoft }]}>
              {segment === 'book' ? (
                <BookOpen size={24} color={colors.espresso} strokeWidth={1.8} />
              ) : (
                <Film size={24} color={colors.espresso} strokeWidth={1.8} />
              )}
            </View>

            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              {selectedYear !== 'All'
                ? `Nothing logged in ${selectedYear}`
                : segment === 'book'
                  ? 'Your Reading Shelf is Empty'
                  : 'No Films or Series Yet'}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {segment === 'book'
                ? 'Archive finished books with ratings and memorable passages to echo back on your Home screen.'
                : 'Keep a curated record of movies and series that moved you, along with favorite lines.'}
            </Text>

            <Pressable
              onPress={handleOpenAdd}
              style={[styles.primaryFullPillBtn, { backgroundColor: colors.espresso }]}
            >
              <Plus size={17} color={colors.espressoText} strokeWidth={2.4} />
              <Text style={[styles.primaryFullPillBtnText, { color: colors.espressoText }]}>
                {segment === 'book' ? 'Log a Book' : 'Log a Movie or Series'}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <MediaDetailModal
        item={detailItem}
        onClose={() => setDetailItem(null)}
        onEdit={handleOpenEdit}
        onDelete={handleDeleteItem}
      />

      <MediaEditorModal
        visible={editorVisible}
        defaultType={defaultMediaType}
        existingItem={editingItem}
        onClose={() => setEditorVisible(false)}
        onSave={handleSaveItem}
        onDelete={handleDeleteItem}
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
    gap: 14,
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
  segmentedBar: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 999,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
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
    fontWeight: '600',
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  mediaCard: {
    width: '48.2%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 10,
    gap: 10,
  },
  coverFrame: {
    position: 'relative',
    borderRadius: 15,
    borderWidth: 1,
    overflow: 'hidden',
  },
  quoteBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardMeta: {
    gap: 3,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 19,
  },
  cardCreator: {
    fontSize: 12,
    marginBottom: 4,
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  starsCluster: {
    flexDirection: 'row',
    gap: 1.5,
  },
  cardDate: {
    fontSize: 10,
    fontWeight: '600',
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
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 270,
    marginBottom: 20,
  },
});
