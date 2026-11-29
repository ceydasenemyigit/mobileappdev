import React, { useCallback, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import {
  BookOpen,
  Clapperboard,
  Film,
  MapPin,
  Plus,
  Quote,
  Star,
  Tv,
} from 'lucide-react-native';

import { MediaCover } from '@/components/MediaCover';
import { MediaDetailModal } from '@/components/MediaDetailModal';
import { MediaEditorModal } from '@/components/MediaEditorModal';
import { PixelCompanion } from '@/components/PixelArt';
import { PlaceDetailModal } from '@/components/PlaceDetailModal';
import { PlaceEditorModal } from '@/components/PlaceEditorModal';
import { useCompanion } from '@/context/CompanionContext';
import {
  addMediaQuote,
  createMediaItem,
  createPlace,
  deleteMediaItem,
  deleteMediaQuote,
  deletePlace,
  getMediaItems,
  getPlaces,
  updateMediaItem,
  updatePlace,
} from '@/db/database';
import { useAppTheme } from '@/theme';
import type {
  CreateMediaItemInput,
  CreatePlaceInput,
  MediaItem,
  MediaType,
  PlaceItem,
} from '@/types';

type LogbookSegment = 'book' | 'screen' | 'places';

function formatShortMonthYear(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) {
    return dateStr;
  }
  const dt = new Date(year, month - 1, day);
  return dt.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export default function LogbookScreen() {
  const { colors, fontPixel } = useAppTheme();
  const { avatar } = useCompanion();

  const [segment, setSegment] = useState<LogbookSegment>('book');
  const [selectedYear, setSelectedYear] = useState<string>('All');
  const [allMedia, setAllMedia] = useState<MediaItem[]>([]);
  const [allPlaces, setAllPlaces] = useState<PlaceItem[]>([]);

  // Media modals
  const [mediaEditorVisible, setMediaEditorVisible] = useState(false);
  const [editingMedia, setEditingMedia] = useState<MediaItem | null>(null);
  const [detailMediaId, setDetailMediaId] = useState<number | null>(null);

  // Place modals
  const [placeEditorVisible, setPlaceEditorVisible] = useState(false);
  const [editingPlace, setEditingPlace] = useState<PlaceItem | null>(null);
  const [detailPlaceId, setDetailPlaceId] = useState<number | null>(null);

  const loadLogbookData = useCallback(async () => {
    const [items, places] = await Promise.all([getMediaItems('all'), getPlaces()]);
    setAllMedia(items);
    setAllPlaces(places);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLogbookData();
    }, [loadLogbookData])
  );

  const detailMedia = useMemo(
    () => allMedia.find((item) => item.id === detailMediaId) ?? null,
    [allMedia, detailMediaId]
  );

  const detailPlace = useMemo(
    () => allPlaces.find((p) => p.id === detailPlaceId) ?? null,
    [allPlaces, detailPlaceId]
  );

  const booksCount = useMemo(
    () => allMedia.filter((item) => item.type === 'book').length,
    [allMedia]
  );
  const screenCount = useMemo(
    () => allMedia.filter((item) => item.type === 'movie' || item.type === 'series').length,
    [allMedia]
  );
  const placesCount = allPlaces.length;

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const yearSet = new Set<string>([String(currentYear), String(currentYear - 1)]);
    for (const item of allMedia) {
      const yr = item.completed_date.slice(0, 4);
      if (/^\d{4}$/.test(yr)) {
        yearSet.add(yr);
      }
    }
    for (const place of allPlaces) {
      const yr = place.visit_date.slice(0, 4);
      if (/^\d{4}$/.test(yr)) {
        yearSet.add(yr);
      }
    }
    const sortedYears = Array.from(yearSet).sort((a, b) => Number(b) - Number(a));
    return ['All', ...sortedYears];
  }, [allMedia, allPlaces]);

  const filteredMedia = useMemo(() => {
    if (segment === 'places') {
      return [];
    }
    return allMedia.filter((item) => {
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
  }, [allMedia, segment, selectedYear]);

  const filteredPlaces = useMemo(() => {
    if (segment !== 'places') {
      return [];
    }
    if (selectedYear === 'All') {
      return allPlaces;
    }
    return allPlaces.filter((p) => p.visit_date.startsWith(`${selectedYear}-`));
  }, [allPlaces, segment, selectedYear]);

  const handleOpenAdd = () => {
    if (segment === 'places') {
      setEditingPlace(null);
      setPlaceEditorVisible(true);
    } else {
      setEditingMedia(null);
      setMediaEditorVisible(true);
    }
  };

  const handleSaveMedia = async (input: CreateMediaItemInput, editingId?: number) => {
    if (editingId !== undefined) {
      await updateMediaItem(editingId, input);
    } else {
      await createMediaItem(input);
    }
    await loadLogbookData();
  };

  const handleDeleteMedia = async (id: number) => {
    if (detailMediaId === id) {
      setDetailMediaId(null);
    }
    await deleteMediaItem(id);
    await loadLogbookData();
  };

  const handleAddInlineQuote = async (
    mediaId: number,
    quoteText: string,
    pageNumber?: string | null
  ) => {
    await addMediaQuote(mediaId, quoteText, pageNumber);
    await loadLogbookData();
  };

  const handleDeleteInlineQuote = async (quoteId: number, mediaId: number) => {
    await deleteMediaQuote(quoteId, mediaId);
    await loadLogbookData();
  };

  const handleSavePlace = async (input: CreatePlaceInput, editingId?: number) => {
    if (editingId !== undefined) {
      await updatePlace(editingId, input);
    } else {
      await createPlace(input);
    }
    await loadLogbookData();
  };

  const handleDeletePlace = async (id: number) => {
    if (detailPlaceId === id) {
      setDetailPlaceId(null);
    }
    await deletePlace(id);
    await loadLogbookData();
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
              LOGBOOK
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
            accessibilityLabel="Add logbook entry"
          >
            <Plus size={20} color={colors.primaryText} strokeWidth={2.6} />
          </Pressable>
        </View>

        <Text
          style={[styles.subtitle, { color: colors.textMutedOnBackground, fontFamily: fontPixel }]}
        >
          {booksCount} BOOKS · {screenCount} SCREEN · {placesCount} PLACES
        </Text>

        {/* 3-Category Segmented Control: Books | Movies & Series | Places */}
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
              size={13}
              color={segment === 'book' ? colors.textOnLight : colors.textSecondary}
              strokeWidth={2.2}
            />
            <Text
              numberOfLines={1}
              style={[
                styles.segmentText,
                {
                  color: segment === 'book' ? colors.textOnLight : colors.textSecondary,
                  fontFamily: fontPixel,
                },
              ]}
            >
              Books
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
              size={13}
              color={segment === 'screen' ? colors.textOnLight : colors.textSecondary}
              strokeWidth={2.2}
            />
            <Text
              numberOfLines={1}
              style={[
                styles.segmentText,
                {
                  color: segment === 'screen' ? colors.textOnLight : colors.textSecondary,
                  fontFamily: fontPixel,
                },
              ]}
            >
              Movies/TV
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setSegment('places')}
            style={[
              styles.segmentBtn,
              segment === 'places' && {
                backgroundColor: colors.surfaceLight,
                borderColor: colors.pixelBorder,
                borderWidth: 2,
              },
            ]}
          >
            <MapPin
              size={13}
              color={segment === 'places' ? colors.textOnLight : colors.textSecondary}
              strokeWidth={2.2}
            />
            <Text
              numberOfLines={1}
              style={[
                styles.segmentText,
                {
                  color: segment === 'places' ? colors.textOnLight : colors.textSecondary,
                  fontFamily: fontPixel,
                },
              ]}
            >
              Places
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
                      color: active ? colors.primaryText : colors.textSecondary,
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

        {/* PLACES GRID */}
        {segment === 'places' ? (
          filteredPlaces.length > 0 ? (
            <View style={styles.grid}>
              {filteredPlaces.map((place) => (
                <Pressable
                  key={place.id}
                  onPress={() => setDetailPlaceId(place.id)}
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
                    {place.photo_uri ? (
                      <Image
                        source={{ uri: place.photo_uri }}
                        style={styles.placeCardPhoto}
                        resizeMode="cover"
                      />
                    ) : (
                      <View
                        style={[
                          styles.placePlaceholder,
                          { backgroundColor: colors.surfaceElevated },
                        ]}
                      >
                        <MapPin size={28} color={colors.accent} strokeWidth={2} />
                        <Text
                          numberOfLines={2}
                          style={[
                            styles.placePlaceholderText,
                            { color: colors.surfaceLight, fontFamily: fontPixel },
                          ]}
                        >
                          {place.location}
                        </Text>
                      </View>
                    )}

                    <View
                      style={[
                        styles.iconOnlyBadge,
                        { backgroundColor: colors.primary, borderColor: colors.pixelBorder },
                      ]}
                    >
                      <MapPin size={12} color={colors.primaryText} strokeWidth={2.4} />
                    </View>
                  </View>

                  <View style={styles.cardMeta}>
                    <Text
                      numberOfLines={2}
                      style={[
                        styles.cardTitle,
                        { color: colors.textPrimary, fontFamily: fontPixel },
                      ]}
                    >
                      {place.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[styles.cardCreator, { color: colors.textSecondary }]}
                    >
                      {place.location}
                    </Text>

                    <View style={styles.cardFooterRow}>
                      <View style={styles.starsCluster}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            size={11}
                            color={n <= place.rating ? colors.accentGold : colors.textMuted}
                            fill={n <= place.rating ? colors.accentGold : 'transparent'}
                          />
                        ))}
                      </View>
                      <Text
                        style={[
                          styles.cardDate,
                          { color: colors.textSecondary, fontFamily: fontPixel },
                        ]}
                      >
                        {formatShortMonthYear(place.visit_date)}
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
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <PixelCompanion avatar={avatar} variant="sitting" size={64} />
              <Text
                style={[styles.emptyTitle, { color: colors.surfaceLight, fontFamily: fontPixel }]}
              >
                {selectedYear !== 'All' ? `NO PLACES IN ${selectedYear}` : 'NO PLACES LOGGED'}
              </Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Pin memorable cafes, parks, and cities you’ve explored with photos and ratings.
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
                  Log a Place
                </Text>
              </Pressable>
            </View>
          )
        ) : /* BOOKS & MOVIES/SERIES GRID */
        filteredMedia.length > 0 ? (
          <View style={styles.grid}>
            {filteredMedia.map((item) => {
              const isMovie = item.type === 'movie';
              const isSeries = item.type === 'series';
              const quoteCount = item.quotes.length;

              return (
                <Pressable
                  key={item.id}
                  onPress={() => setDetailMediaId(item.id)}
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

                    {/* Clean Icon-Only Movie (Clapperboard) vs Series (Tv) Pixel Badge */}
                    {isMovie || isSeries ? (
                      <View
                        style={[
                          styles.iconOnlyBadge,
                          {
                            backgroundColor: isSeries ? colors.accentGold : colors.primary,
                            borderColor: colors.pixelBorder,
                          },
                        ]}
                        accessibilityLabel={isSeries ? 'Series' : 'Movie'}
                      >
                        {isSeries ? (
                          <Tv size={13} color={colors.textOnLight} strokeWidth={2.4} />
                        ) : (
                          <Clapperboard size={13} color={colors.primaryText} strokeWidth={2.4} />
                        )}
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
            <PixelCompanion avatar={avatar} variant="sitting" size={64} />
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
              <Plus size={16} color={colors.primaryText} strokeWidth={2.6} />
              <Text
                style={[styles.emptyCtaText, { color: colors.primaryText, fontFamily: fontPixel }]}
              >
                {segment === 'book' ? 'Log a Book' : 'Log a Movie'}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <MediaDetailModal
        item={detailMedia}
        onClose={() => setDetailMediaId(null)}
        onEdit={(item) => {
          setEditingMedia(item);
          setMediaEditorVisible(true);
        }}
        onDelete={handleDeleteMedia}
        onAddQuote={handleAddInlineQuote}
        onDeleteQuote={handleDeleteInlineQuote}
      />

      <MediaEditorModal
        visible={mediaEditorVisible}
        defaultType={defaultMediaType}
        existingItem={editingMedia}
        onClose={() => setMediaEditorVisible(false)}
        onSave={handleSaveMedia}
        onDelete={handleDeleteMedia}
      />

      <PlaceDetailModal
        place={detailPlace}
        onClose={() => setDetailPlaceId(null)}
        onEdit={(place) => {
          setEditingPlace(place);
          setPlaceEditorVisible(true);
        }}
        onDelete={handleDeletePlace}
      />

      <PlaceEditorModal
        visible={placeEditorVisible}
        existingPlace={editingPlace}
        onClose={() => setPlaceEditorVisible(false)}
        onSave={handleSavePlace}
        onDelete={handleDeletePlace}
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
    gap: 5,
    paddingVertical: 9,
    borderRadius: 5,
  },
  segmentText: { fontSize: 11, fontWeight: '700' },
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
  placeCardPhoto: {
    width: '100%',
    height: 150,
  },
  placePlaceholder: {
    width: '100%',
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    gap: 8,
  },
  placePlaceholderText: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  iconOnlyBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: 26,
    height: 26,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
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
  quoteCountText: { fontSize: 9, fontWeight: '700' },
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
