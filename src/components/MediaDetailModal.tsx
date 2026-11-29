import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  BookOpen,
  Calendar,
  Clapperboard,
  Pencil,
  Plus,
  Quote,
  Star,
  Trash2,
  Tv,
  X,
} from 'lucide-react-native';

import { MediaCover } from '@/components/MediaCover';
import { formatDisplayDate } from '@/db/database';
import { useAppTheme } from '@/theme';
import type { MediaItem } from '@/types';

function formatPageBadge(page: string): string {
  const trimmed = page.trim();
  if (/^p\.?\s*/i.test(trimmed)) {
    return trimmed;
  }
  return `p. ${trimmed}`;
}

interface MediaDetailModalProps {
  item: MediaItem | null;
  onClose: () => void;
  onEdit: (item: MediaItem) => void;
  onDelete: (id: number) => Promise<void>;
  onAddQuote?: (mediaId: number, quoteText: string, pageNumber?: string | null) => Promise<void>;
  onDeleteQuote?: (quoteId: number, mediaId: number) => Promise<void>;
}

export function MediaDetailModal({
  item,
  onClose,
  onEdit,
  onDelete,
  onAddQuote,
  onDeleteQuote,
}: MediaDetailModalProps) {
  const { colors, fontPixel } = useAppTheme();

  const [addingQuote, setAddingQuote] = useState(false);
  const [newQuoteText, setNewQuoteText] = useState('');
  const [newPageNumber, setNewPageNumber] = useState('');
  const [savingQuote, setSavingQuote] = useState(false);

  useEffect(() => {
    setAddingQuote(false);
    setNewQuoteText('');
    setNewPageNumber('');
  }, [item?.id]);

  if (!item) {
    return null;
  }

  const isBook = item.type === 'book';
  const typeBadge =
    item.type === 'book' ? 'BOOK' : item.type === 'series' ? 'SERIES' : 'MOVIE';
  const TypeIcon =
    item.type === 'book' ? BookOpen : item.type === 'series' ? Tv : Clapperboard;

  const handleDelete = () => {
    Alert.alert('Remove from Shelf', `Delete "${item.title}" permanently?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await onDelete(item.id);
          onClose();
        },
      },
    ]);
  };

  const handleSaveInlineQuote = async () => {
    if (!newQuoteText.trim() || !onAddQuote) {
      Alert.alert('Quote Required', 'Enter a quote passage first.');
      return;
    }
    setSavingQuote(true);
    try {
      await onAddQuote(item.id, newQuoteText.trim(), newPageNumber.trim() || null);
      setNewQuoteText('');
      setNewPageNumber('');
      setAddingQuote(false);
    } finally {
      setSavingQuote(false);
    }
  };

  return (
    <Modal
      visible={Boolean(item)}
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
          >
            <X size={18} color={colors.textPrimary} />
          </Pressable>

          <View
            style={[
              styles.typeHeaderPill,
              {
                backgroundColor:
                  item.type === 'series' ? colors.accentGold : colors.primary,
                borderColor: colors.pixelBorder,
              },
            ]}
          >
            <TypeIcon
              size={13}
              color={item.type === 'series' ? '#111611' : '#FFFFFF'}
              strokeWidth={2.2}
            />
            <Text
              style={[
                styles.kicker,
                {
                  color: item.type === 'series' ? '#111611' : '#FFFFFF',
                  fontFamily: fontPixel,
                },
              ]}
            >
              {typeBadge}
            </Text>
          </View>

          <Pressable
            onPress={() => {
              onClose();
              onEdit(item);
            }}
            style={[
              styles.editBtn,
              { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
            ]}
          >
            <Pencil size={13} color={colors.textOnLight} strokeWidth={2.2} />
            <Text style={[styles.editText, { color: colors.textOnLight, fontFamily: fontPixel }]}>
              Edit
            </Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.coverShowcase}>
            <View
              style={[
                styles.coverFrame,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <MediaCover
                coverUri={item.cover_uri}
                title={item.title}
                creator={item.creator}
                type={item.type}
                height={230}
              />
            </View>
          </View>

          <Text style={[styles.title, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
            {item.title}
          </Text>
          <Text style={[styles.creator, { color: colors.textSecondary }]}>{item.creator}</Text>

          <View style={styles.metaRow}>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={17}
                  color={n <= item.rating ? colors.accentGold : colors.surfaceElevated}
                  fill={n <= item.rating ? colors.accentGold : 'transparent'}
                />
              ))}
            </View>
            <View style={styles.dateRow}>
              <Calendar size={13} color={colors.accent} />
              <Text style={[styles.dateText, { color: colors.textPrimary, fontFamily: fontPixel }]}>
                {formatDisplayDate(item.completed_date)}
              </Text>
            </View>
          </View>

          {/* Book Quotes (multiple with page numbers) / Favorite Lines */}
          <View style={styles.quotesBlock}>
            <View style={styles.quotesHeaderRow}>
              <View style={styles.quotesTitleCluster}>
                <Quote size={14} color={colors.accentGold} strokeWidth={2.2} />
                <Text
                  style={[
                    styles.quotesHeading,
                    { color: colors.surfaceLight, fontFamily: fontPixel },
                  ]}
                >
                  {isBook ? `BOOK QUOTES (${item.quotes.length})` : 'FAVORITE LINE'}
                </Text>
              </View>

              {isBook && onAddQuote ? (
                <Pressable
                  onPress={() => setAddingQuote((prev) => !prev)}
                  style={[
                    styles.inlineAddBtn,
                    { backgroundColor: colors.primary, borderColor: colors.pixelBorder },
                  ]}
                >
                  <Plus size={13} color={colors.primaryText} strokeWidth={2.6} />
                  <Text
                    style={[
                      styles.inlineAddBtnText,
                      { color: colors.primaryText, fontFamily: fontPixel },
                    ]}
                  >
                    {addingQuote ? 'Close' : 'Add Quote'}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {/* Quick Inline Book Quote Composer */}
            {isBook && addingQuote && onAddQuote ? (
              <View
                style={[
                  styles.inlineComposer,
                  { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                ]}
              >
                <TextInput
                  value={newQuoteText}
                  onChangeText={setNewQuoteText}
                  placeholder="Write quote text..."
                  placeholderTextColor={colors.textMuted}
                  multiline
                  textAlignVertical="top"
                  style={[
                    styles.inlineQuoteInput,
                    {
                      backgroundColor: colors.surfaceInput,
                      borderColor: colors.pixelBorder,
                      color: colors.textPrimary,
                    },
                  ]}
                />
                <View style={styles.inlineComposerRow}>
                  <TextInput
                    value={newPageNumber}
                    onChangeText={setNewPageNumber}
                    placeholder="Page (e.g. 42)"
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.inlinePageInput,
                      {
                        backgroundColor: colors.surfaceInput,
                        borderColor: colors.pixelBorder,
                        color: colors.textPrimary,
                        fontFamily: fontPixel,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={handleSaveInlineQuote}
                    disabled={savingQuote}
                    style={[
                      styles.inlineSaveBtn,
                      {
                        backgroundColor: colors.primary,
                        borderColor: colors.pixelBorder,
                        opacity: savingQuote ? 0.65 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.inlineAddBtnText,
                        { color: colors.primaryText, fontFamily: fontPixel },
                      ]}
                    >
                      {savingQuote ? 'Saving...' : 'Save'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {item.quotes.length > 0 ? (
              <View style={styles.quotesList}>
                {item.quotes.map((q) => (
                  <View
                    key={q.id}
                    style={[
                      styles.quoteCard,
                      { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
                    ]}
                  >
                    <Text style={[styles.quoteBody, { color: colors.textOnLight }]}>
                      “{q.quote_text}”
                    </Text>

                    <View style={styles.quoteFooterRow}>
                      {q.page_number ? (
                        <View
                          style={[
                            styles.pageBadge,
                            { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                          ]}
                        >
                          <Text
                            style={[
                              styles.pageBadgeText,
                              { color: colors.accent, fontFamily: fontPixel },
                            ]}
                          >
                            {formatPageBadge(q.page_number)}
                          </Text>
                        </View>
                      ) : (
                        <View />
                      )}

                      {onDeleteQuote ? (
                        <Pressable
                          onPress={() => onDeleteQuote(q.id, item.id)}
                          hitSlop={8}
                          accessibilityLabel="Delete quote"
                        >
                          <Trash2 size={14} color={colors.textMutedOnLight} />
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <View
                style={[
                  styles.emptyQuotePanel,
                  { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                ]}
              >
                <Text style={[styles.emptyQuoteText, { color: colors.textSecondary }]}>
                  {isBook
                    ? 'No passages saved yet. Tap "+ Add Quote" to archive your favorite lines and page numbers.'
                    : 'No favorite line saved yet.'}
                </Text>
              </View>
            )}
          </View>

          {item.notes ? (
            <View
              style={[
                styles.notesCard,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <Text style={[styles.notesLabel, { color: colors.accent, fontFamily: fontPixel }]}>
                NOTES
              </Text>
              <Text style={[styles.notesBody, { color: colors.textPrimary }]}>{item.notes}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={handleDelete}
            style={[
              styles.deleteButton,
              { backgroundColor: colors.dangerSoft, borderColor: colors.pixelBorder },
            ]}
          >
            <Trash2 size={15} color={colors.danger} />
            <Text style={[styles.deleteText, { color: colors.danger, fontFamily: fontPixel }]}>
              Remove from Shelf
            </Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 3,
  },
  squareBtn: {
    width: 34,
    height: 34,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeHeaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
    borderWidth: 2,
  },
  kicker: { fontSize: 11, fontWeight: '700', letterSpacing: 1.4 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 2,
  },
  editText: { fontSize: 12, fontWeight: '700' },
  content: { padding: 18, paddingBottom: 40 },
  coverShowcase: { alignItems: 'center', marginBottom: 16 },
  coverFrame: {
    width: 178,
    padding: 8,
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 5,
  },
  title: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  creator: { fontSize: 14, textAlign: 'center', marginTop: 4, marginBottom: 14 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  starsRow: { flexDirection: 'row', gap: 3 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dateText: { fontSize: 11, fontWeight: '700' },
  quotesBlock: { marginBottom: 18, gap: 10 },
  quotesHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quotesTitleCluster: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  quotesHeading: { fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  inlineAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 3,
  },
  inlineAddBtnText: { fontSize: 11, fontWeight: '700' },
  inlineComposer: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: 12,
    gap: 10,
  },
  inlineQuoteInput: {
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 14,
    lineHeight: 20,
    minHeight: 70,
  },
  inlineComposerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inlinePageInput: {
    flex: 1,
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
  },
  inlineSaveBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  quotesList: { gap: 10 },
  quoteCard: {
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 5,
    padding: 14,
    gap: 10,
  },
  quoteBody: { fontSize: 14, lineHeight: 22, fontStyle: 'italic' },
  quoteFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  pageBadgeText: { fontSize: 10, fontWeight: '700' },
  emptyQuotePanel: {
    borderRadius: 8,
    borderWidth: 2,
    padding: 14,
  },
  emptyQuoteText: { fontSize: 13, lineHeight: 19 },
  notesCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: 15,
    marginBottom: 20,
  },
  notesLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 8 },
  notesBody: { fontSize: 14, lineHeight: 22 },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingVertical: 12,
  },
  deleteText: { fontSize: 13, fontWeight: '700' },
});
