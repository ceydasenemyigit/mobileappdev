import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import {
  BookMarked,
  ChevronLeft,
  Quote,
  Search,
  Share2,
  Trash2,
  X,
} from 'lucide-react-native';

import { PixelCompanion } from '@/components/PixelArt';
import { useCompanion } from '@/context/CompanionContext';
import { deleteMediaQuote, getSavedQuotes } from '@/db/database';
import { useAppTheme } from '@/theme';
import type { DailyQuote } from '@/types';

function formatPageBadge(page: string): string {
  const trimmed = page.trim();
  return /^p\.?\s*/i.test(trimmed) ? trimmed : `p. ${trimmed}`;
}

export default function QuotesScreen() {
  const { colors, fontPixel } = useAppTheme();
  const { avatar } = useCompanion();

  const [quotes, setQuotes] = useState<DailyQuote[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMediaId, setSelectedMediaId] = useState<number | null>(null);

  const loadQuotes = useCallback(async () => {
    const saved = await getSavedQuotes();
    setQuotes(saved);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadQuotes();
    }, [loadQuotes])
  );

  // Unique books/media items present in saved quotes for the filter pill strip
  const sourceOptions = useMemo(() => {
    const seen = new Map<number, { mediaId: number; title: string; count: number }>();
    for (const q of quotes) {
      const existing = seen.get(q.media_id);
      if (existing) {
        existing.count += 1;
      } else {
        seen.set(q.media_id, { mediaId: q.media_id, title: q.title, count: 1 });
      }
    }
    return Array.from(seen.values());
  }, [quotes]);

  // If the currently selected filter's quotes were all deleted, fall back to All
  const activeMediaId = useMemo(() => {
    if (selectedMediaId === null) {
      return null;
    }
    return sourceOptions.some((s) => s.mediaId === selectedMediaId) ? selectedMediaId : null;
  }, [selectedMediaId, sourceOptions]);

  const filteredQuotes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return quotes.filter((item) => {
      if (activeMediaId !== null && item.media_id !== activeMediaId) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        item.quote.toLowerCase().includes(query) ||
        item.title.toLowerCase().includes(query) ||
        item.creator.toLowerCase().includes(query) ||
        (item.page_number?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [activeMediaId, quotes, searchQuery]);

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

  const handleDeleteQuote = async (item: DailyQuote) => {
    await deleteMediaQuote(item.id, item.media_id);
    setQuotes((prev) => prev.filter((q) => q.id !== item.id));
  };

  const confirmDeleteQuote = (item: DailyQuote) => {
    Alert.alert('Delete Quote', `Remove this quote from "${item.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => handleDeleteQuote(item),
      },
    ]);
  };

  const hasActiveFilters = searchQuery.trim().length > 0 || activeMediaId !== null;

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
          <Quote size={18} color={colors.accentGold} strokeWidth={2.4} />
          <Text style={[styles.topBarTitle, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
            QUOTES JAR
          </Text>
        </View>

        <Pressable
          onPress={() => router.push('/(tabs)/logbook')}
          hitSlop={8}
          style={[
            styles.topLogbookBtn,
            { backgroundColor: colors.primary, borderColor: colors.pixelBorder },
          ]}
          accessibilityLabel="Open Logbook to add quotes"
        >
          <BookMarked size={16} color={colors.primaryText} strokeWidth={2.4} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Summary Banner */}
        <View
          style={[
            styles.summaryBanner,
            { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
          ]}
        >
          <Text
            style={[
              styles.summaryKicker,
              { color: colors.textMutedOnLight, fontFamily: fontPixel },
            ]}
          >
            BOOK & MEDIA HIGHLIGHTS
          </Text>
          <Text style={[styles.summaryTitle, { color: colors.textOnLight, fontFamily: fontPixel }]}>
            {quotes.length} {quotes.length === 1 ? 'QUOTE SAVED' : 'QUOTES SAVED'}
          </Text>
          <Text style={[styles.summarySubtitle, { color: colors.textMutedOnLight }]}>
            {sourceOptions.length > 0
              ? `Collected from ${sourceOptions.length} ${sourceOptions.length === 1 ? 'title' : 'titles'} in your Logbook`
              : 'Save favorite passages in your Logbook to build your archive'}
          </Text>
        </View>

        {quotes.length > 0 ? (
          <>
            {/* Search Bar */}
            <View
              style={[
                styles.searchBar,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <Search size={15} color={colors.textSecondary} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search quotes, books, authors, pages..."
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.textPrimary }]}
              />
              {searchQuery.length > 0 ? (
                <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                  <X size={15} color={colors.textSecondary} />
                </Pressable>
              ) : null}
            </View>

            {/* Book / Title Filter Pill Strip */}
            {sourceOptions.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterStrip}
              >
                <Pressable
                  onPress={() => setSelectedMediaId(null)}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: activeMediaId === null ? colors.primary : colors.surface,
                      borderColor: colors.pixelBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      {
                        color: activeMediaId === null ? colors.primaryText : colors.textSecondary,
                        fontFamily: fontPixel,
                      },
                    ]}
                  >
                    All ({quotes.length})
                  </Text>
                </Pressable>

                {sourceOptions.map((src) => {
                  const selected = activeMediaId === src.mediaId;
                  return (
                    <Pressable
                      key={src.mediaId}
                      onPress={() =>
                        setSelectedMediaId(selected ? null : src.mediaId)
                      }
                      style={[
                        styles.filterPill,
                        {
                          backgroundColor: selected ? colors.primary : colors.surface,
                          borderColor: colors.pixelBorder,
                        },
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.filterPillText,
                          {
                            color: selected ? colors.primaryText : colors.textSecondary,
                            fontFamily: fontPixel,
                          },
                        ]}
                      >
                        {src.title} ({src.count})
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}

            {/* Quotes List */}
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

                      <View style={styles.quoteActions}>
                        <Pressable
                          onPress={() => handleShareQuote(item)}
                          hitSlop={6}
                          style={[
                            styles.miniActionBtn,
                            { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                          ]}
                          accessibilityLabel={`Share quote from ${item.title}`}
                        >
                          <Share2 size={13} color={colors.textPrimary} />
                        </Pressable>

                        <Pressable
                          onPress={() => confirmDeleteQuote(item)}
                          hitSlop={6}
                          style={[
                            styles.miniActionBtn,
                            { backgroundColor: colors.dangerSoft, borderColor: colors.pixelBorder },
                          ]}
                          accessibilityLabel={`Delete quote from ${item.title}`}
                        >
                          <Trash2 size={13} color={colors.danger} />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <View
                style={[
                  styles.emptyFilterCard,
                  { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                ]}
              >
                <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                  No quotes match your current filter.
                </Text>
                {hasActiveFilters ? (
                  <Pressable
                    onPress={() => {
                      setSearchQuery('');
                      setSelectedMediaId(null);
                    }}
                    style={[
                      styles.clearFilterBtn,
                      { backgroundColor: colors.surfaceElevated, borderColor: colors.pixelBorder },
                    ]}
                  >
                    <Text
                      style={[
                        styles.clearFilterBtnText,
                        { color: colors.surfaceLight, fontFamily: fontPixel },
                      ]}
                    >
                      Clear Filters
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            )}
          </>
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
              QUOTES JAR IS EMPTY
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Save memorable lines and page numbers on your books in the Logbook to collect them
              here.
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/logbook')}
              style={[
                styles.emptyCtaBtn,
                { backgroundColor: colors.primary, borderColor: colors.pixelBorder },
              ]}
            >
              <BookMarked size={15} color={colors.primaryText} strokeWidth={2.5} />
              <Text
                style={[styles.emptyCtaText, { color: colors.primaryText, fontFamily: fontPixel }]}
              >
                Open Logbook
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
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
  topLogbookBtn: {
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
    gap: 12,
  },
  summaryBanner: {
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 5,
    padding: 14,
    gap: 3,
  },
  summaryKicker: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  summaryTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  summarySubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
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
  filterStrip: { gap: 8, paddingRight: 8 },
  filterPill: {
    maxWidth: 190,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  filterPillText: { fontSize: 11, fontWeight: '700' },
  quotesList: { gap: 11 },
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
  quoteActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyFilterCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  clearFilterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 3,
  },
  clearFilterBtnText: { fontSize: 11, fontWeight: '700' },
  emptyCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 5,
    paddingHorizontal: 18,
    paddingVertical: 24,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: { fontSize: 14, fontWeight: '700', letterSpacing: 1 },
  emptySubtitle: { fontSize: 13, lineHeight: 20, textAlign: 'center' },
  emptyCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    marginTop: 4,
  },
  emptyCtaText: { fontSize: 12, fontWeight: '700' },
});
