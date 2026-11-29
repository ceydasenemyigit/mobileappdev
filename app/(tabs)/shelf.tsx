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
import { BookOpen, Clapperboard, Film, Plus, Quote, Star, Tv } from 'lucide-react-native';

import { MediaCover } from '@/components/MediaCover';
import { MediaDetailModal } from '@/components/MediaDetailModal';
import { MediaEditorModal } from '@/components/MediaEditorModal';
import { PixelCat } from '@/components/PixelArt';
import {
  addMediaQuote,
  createMediaItem,
  deleteMediaItem,
  deleteMediaQuote,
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
  const { colors, fontPixel } = useAppTheme();

  const [segment, setSegment] = useState<ShelfSegment>('book');
  const [selectedYear, setSelectedYear] = useState<string>('All');
  const [allItems, setAllItems] = useState<MediaItem[]>([]);

  const [editorVisible, setEditorVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null);
  const [detailItemId, setDetailItemId] = useState<number | null>(null);

  const loadItems = useCallback(async () => {
    const items = await getMediaItems('all');
    setAllItems(items);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadItems();
    }, [loadItems])
  );

  const detailItem = useMemo(
    () => allItems.find((item) => item.id === detailItemId) ?? null,
    [allItems, detailItemId]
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
    if (detailItemId === id) {
      setDetailItemId(null);
    }
    await deleteMediaItem(id);
    await loadItems();
  };

  const handleAddInlineQuote = async (
    mediaId: number,
    quoteText: string,
    pageNumber?: string | null
  ) => {
    await addMediaQuote(mediaId, quoteText, pageNumber);
    await loadItems();
  };

  const handleDeleteInlineQuote = async (quoteId: number, mediaId: number) => {
    await deleteMediaQuote(quoteId, mediaId);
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
        {/* Pixel Banner Header */}
        <View
          style={[
            styles.titleBanner,
            { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
          ]}
        >
          <View>
            <Text style={[styles.kicker, { color: colors.textMutedOnLight, fontFamily: fontPixel }]}>
              LIFE ARCHIVE
            </Text>
            <Text style={[styles.title, { color: colors.textOnLight, fontFamily: fontPixel }]}>
              MEDIA SHELF
            </Text>
          </View>

          <Pressable
            onPress={handleOpenAdd}
            style={({ pressed }) => [
              styles.addSquareBtn,
              {
                backgroundColor: colors.primary,
                borderColor: colors.pixelBorder,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
            accessibilityLabel="Add book or movie"
          >
            <Plus size={20} color="#FFFFFF" strokeWidth={2.6} />
          </Pressable>
        </View>

        <Text style={[styles.subtitle, { color: colors.textSecondary, fontFamily: fontPixel }]}>
          {booksCount} {booksCount === 1 ? 'BOOK' : 'BOOKS'} · {screenCount}{' '}
          {screenCount === 1 ? 'FILM & SERIES' : 'FILMS & SERIES'}
        </Text>

        {/* Retro Segmented Control */}
        <View
          style={[
            styles.segmentedBar,
            { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
          ]}
        >
          <Pressable
            onPress={() => setSegment('book')}
            style={[
              styles.segmentBtn,
              segment === 'book' && {
                backgroundColor: colors.surfaceLight,
                borderColor: colors.pixelBorder,
                borderWidth: 2,
              },
            ]}
          >
            <BookOpen
              size={14}
              color={segment === 'book' ? colors.textOnLight : colors.textSecondary}
              strokeWidth={2.2}
            />
            <Text
              style={[
                styles.segmentText,
                {
                  color: segment === 'book' ? colors.textOnLight : colors.textSecondary,
                  fontFamily: fontPixel,
                },
              ]}
            >
              Books Read
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setSegment('screen')}
            style={[
              styles.segmentBtn,
              segment === 'screen' && {
                backgroundColor: colors.surfaceLight,
                borderColor: colors.pixelBorder,
                borderWidth: 2,
              },
            ]}
          >
            <Film
              size={14}
              color={segment === 'screen' ? colors.textOnLight : colors.textSecondary}
              strokeWidth={2.2}
            />
            <Text
              style={[
                styles.segmentText,
                {
                  color: segment === 'screen' ? colors.textOnLight : colors.textSecondary,
                  fontFamily: fontPixel,
                },
              ]}
            >
              Movies & Series
            </Text>
          </Pressable>
        </View>

        {/* Year Filter Chips */}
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
                      color: active ? '#FFFFFF' : colors.textSecondary,
                      fontFamily: fontPixel,
                    },
                  ]}
                >
                  {year}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* 2-Column Retro Grid */}
        {filteredItems.length > 0 ? (
          <View style={styles.grid}>
            {filteredItems.map((item) => {
              const isMovie = item.type === 'movie';
              const isSeries = item.type === 'series';
              const quoteCount = item.quotes.length;

              return (
                <Pressable
                  key={item.id}
                  onPress={() => setDetailItemId(item.id)}
                  style={({ pressed }) => [
                    styles.mediaCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.pixelBorder,
                      opacity: pressed ? 0.9 : 1,
                    },
                  ]}
                >
                  <View style={[styles.coverFrame, { borderColor: colors.pixelBorder }]}>
                    <MediaCover
                      coverUri={item.cover_uri}
                      title={item.title}
                      creator={item.creator}
                      type={item.type}
                      height={164}
                    />

                    {/* Distinct Movie vs. Series Pixel Badge */}
                    {isMovie || isSeries ? (
                      <View
                        style={[
                          styles.mediaTypeBadge,
                          {
                            backgroundColor: isSeries ? colors.accentGold : colors.primary,
                            borderColor: colors.pixelBorder,
                          },
                        ]}
                      >
                        {isSeries ? (
                          <Tv size={10} color="#111611" strokeWidth={2.5} />
                        ) : (
                          <Clapperboard size={10} color="#FFFFFF" strokeWidth={2.5} />
                        )}
                        <Text
                          style={[
                            styles.mediaTypeBadgeText,
                            {
                              color: isSeries ? '#111611' : '#FFFFFF',
                              fontFamily: fontPixel,
                            },
                          ]}
                        >
                          {isSeries ? 'SERIES' : 'MOVIE'}
                        </Text>
                      </View>
                    ) : null}

                    {/* Quote Count Badge */}
                    {quoteCount > 0 ? (
                      <View
                        style={[
                          styles.quoteBadge,
                          { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
                        ]}
                      >
                        <Quote size={10} color={colors.textOnLight} strokeWidth={2.5} />
                        {quoteCount > 1 ? (
                          <Text
                            style={[
                              styles.quoteCountText,
                              { color: colors.textOnLight, fontFamily: fontPixel },
                            ]}
                          >
                            {quoteCount}
                          </Text>
                        ) : null}
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.cardMeta}>
                    <Text
                      numberOfLines={2}
                      style={[
                        styles.cardTitle,
                        { color: colors.textPrimary, fontFamily: fontPixel },
                      ]}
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
                            color={n <= item.rating ? colors.accentGold : colors.textMuted}
                            fill={n <= item.rating ? colors.accentGold : 'transparent'}
                          />
                        ))}
                      </View>
                      <Text
                        style={[
                          styles.cardDate,
                          { color: colors.textSecondary, fontFamily: fontPixel },
                        ]}
                      >
                        {formatShortMonthYear(item.completed_date)}
                      </Text>
                    </View>
                  </View>
                </Pressable>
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
            <PixelCat variant="sitting" size={64} />
            <Text
              style={[styles.emptyTitle, { color: colors.surfaceLight, fontFamily: fontPixel }]}
            >
              {selectedYear !== 'All'
                ? `EMPTY IN ${selectedYear}`
                : segment === 'book'
                  ? 'NO BOOKS LOGGED'
                  : 'NO FILMS LOGGED'}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {segment === 'book'
                ? 'Log finished books with star ratings and multiple quotes with page numbers.'
                : 'Archive movies and series that stayed with you along with memorable lines.'}
            </Text>

            <Pressable
              onPress={handleOpenAdd}
              style={[
                styles.emptyCtaBtn,
                { backgroundColor: colors.primary, borderColor: colors.pixelBorder },
              ]}
            >
              <Plus size={16} color="#FFFFFF" strokeWidth={2.6} />
              <Text style={[styles.emptyCtaText, { color: '#FFFFFF', fontFamily: fontPixel }]}>
                {segment === 'book' ? 'Log a Book' : 'Log a Movie'}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <MediaDetailModal
        item={detailItem}
        onClose={() => setDetailItemId(null)}
        onEdit={handleOpenEdit}
        onDelete={handleDeleteItem}
        onAddQuote={handleAddInlineQuote}
        onDeleteQuote={handleDeleteInlineQuote}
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
  segmentedBar: {
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 9,
    borderRadius: 5,
  },
  segmentText: { fontSize: 12, fontWeight: '700' },
  yearRow: { gap: 8, paddingRight: 8 },
  yearChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  yearChipText: { fontSize: 12, fontWeight: '700' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  mediaCard: {
    width: '48.2%',
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 9,
    gap: 9,
  },
  coverFrame: {
    position: 'relative',
    borderRadius: 5,
    borderWidth: 2,
    overflow: 'hidden',
  },
  mediaTypeBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  mediaTypeBadgeText: {
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  quoteBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 5,
    height: 22,
    borderRadius: 4,
    borderWidth: 1.5,
    justifyContent: 'center',
  },
  quoteCountText: {
    fontSize: 9,
    fontWeight: '700',
  },
  cardMeta: { gap: 3 },
  cardTitle: { fontSize: 13, fontWeight: '700', lineHeight: 18 },
  cardCreator: { fontSize: 11, marginBottom: 4 },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  starsCluster: { flexDirection: 'row', gap: 1.5 },
  cardDate: { fontSize: 9, fontWeight: '700' },
  emptyCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', letterSpacing: 1, textAlign: 'center' },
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
    marginTop: 6,
  },
  emptyCtaText: { fontSize: 13, fontWeight: '700' },
});
