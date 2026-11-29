import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import {
  BookOpen,
  Clapperboard,
  ImagePlus,
  Plus,
  Quote,
  Star,
  Trash2,
  Tv,
  X,
} from 'lucide-react-native';

import { useAppLock } from '@/components/LockScreen';
import { getTodayDateString } from '@/db/database';
import { useAppTheme } from '@/theme';
import type { CreateMediaItemInput, MediaItem, MediaQuoteInput, MediaType } from '@/types';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function formatPageBadge(page: string): string {
  const trimmed = page.trim();
  if (/^p\.?\s*/i.test(trimmed)) {
    return trimmed;
  }
  return `p. ${trimmed}`;
}

interface MediaEditorModalProps {
  visible: boolean;
  defaultType: MediaType;
  existingItem: MediaItem | null;
  onClose: () => void;
  onSave: (input: CreateMediaItemInput, editingId?: number) => Promise<void>;
  onDelete?: (id: number) => Promise<void>;
}

export function MediaEditorModal({
  visible,
  defaultType,
  existingItem,
  onClose,
  onSave,
  onDelete,
}: MediaEditorModalProps) {
  const { colors, fontPixel } = useAppTheme();
  const { suppressNextLock } = useAppLock();

  const [type, setType] = useState<MediaType>(defaultType);
  const [title, setTitle] = useState('');
  const [creator, setCreator] = useState('');
  const [completedDate, setCompletedDate] = useState(getTodayDateString());
  const [rating, setRating] = useState(5);
  const [coverUri, setCoverUri] = useState<string | null>(null);

  // Multi-quote state for books
  const [bookQuotes, setBookQuotes] = useState<MediaQuoteInput[]>([]);
  const [draftQuoteText, setDraftQuoteText] = useState('');
  const [draftPageNumber, setDraftPageNumber] = useState('');

  // Single favorite line state for movies / series
  const [screenQuote, setScreenQuote] = useState('');

  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      if (existingItem) {
        setType(existingItem.type);
        setTitle(existingItem.title);
        setCreator(existingItem.creator);
        setCompletedDate(existingItem.completed_date);
        setRating(existingItem.rating);
        setCoverUri(existingItem.cover_uri);
        const existingQuotes: MediaQuoteInput[] =
          existingItem.quotes.length > 0
            ? existingItem.quotes.map((q) => ({
                quote_text: q.quote_text,
                page_number: q.page_number,
              }))
            : existingItem.favorite_quote
              ? [{ quote_text: existingItem.favorite_quote, page_number: null }]
              : [];
        setBookQuotes(existingQuotes);
        setScreenQuote(existingQuotes[0]?.quote_text ?? '');
        setDraftQuoteText('');
        setDraftPageNumber('');
        setNotes(existingItem.notes ?? '');
      } else {
        setType(defaultType);
        setTitle('');
        setCreator('');
        setCompletedDate(getTodayDateString());
        setRating(4);
        setCoverUri(null);
        setBookQuotes([]);
        setScreenQuote('');
        setDraftQuoteText('');
        setDraftPageNumber('');
        setNotes('');
      }
    }
  }, [defaultType, existingItem, visible]);

  const handlePickCover = async () => {
    suppressNextLock();
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permission Needed',
        'Allow photo library access so you can attach a book cover or movie poster.'
      );
      return;
    }

    suppressNextLock();
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [2, 3],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setCoverUri(result.assets[0].uri);
    }
  };

  const handleAddBookQuote = () => {
    const cleanQuote = draftQuoteText.trim();
    if (!cleanQuote) {
      Alert.alert('Quote Required', 'Enter quote text before adding.');
      return;
    }
    const cleanPage = draftPageNumber.trim() || null;
    setBookQuotes((prev) => [...prev, { quote_text: cleanQuote, page_number: cleanPage }]);
    setDraftQuoteText('');
    setDraftPageNumber('');
  };

  const handleRemoveBookQuote = (index: number) => {
    setBookQuotes((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSavePress = async () => {
    if (!title.trim()) {
      Alert.alert('Title Required', 'Please enter the title of the book, movie, or series.');
      return;
    }
    if (!creator.trim()) {
      Alert.alert(
        type === 'book' ? 'Author Required' : 'Director / Creator Required',
        `Please enter the ${type === 'book' ? 'author' : 'director or creator'}.`
      );
      return;
    }
    if (!DATE_REGEX.test(completedDate.trim())) {
      Alert.alert('Invalid Date', 'Please use YYYY-MM-DD format (for example, 2026-11-29).');
      return;
    }

    let finalQuotes: MediaQuoteInput[] = [];
    if (type === 'book') {
      finalQuotes = [...bookQuotes];
      if (draftQuoteText.trim()) {
        finalQuotes.push({
          quote_text: draftQuoteText.trim(),
          page_number: draftPageNumber.trim() || null,
        });
      }
    } else if (screenQuote.trim()) {
      finalQuotes = [{ quote_text: screenQuote.trim(), page_number: null }];
    }

    setSaving(true);
    try {
      await onSave(
        {
          type,
          title: title.trim(),
          creator: creator.trim(),
          completed_date: completedDate.trim(),
          rating,
          cover_uri: coverUri,
          favorite_quote: finalQuotes[0]?.quote_text ?? null,
          quotes: finalQuotes,
          notes: notes.trim() || null,
        },
        existingItem?.id
      );
      onClose();
    } catch (error) {
      console.error('Failed to save media item:', error);
      Alert.alert('Could Not Save', 'Something went wrong while saving to your Media Shelf.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePress = () => {
    if (!existingItem || !onDelete) {
      return;
    }
    Alert.alert('Remove from Shelf', `Delete "${existingItem.title}" permanently?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await onDelete(existingItem.id);
          onClose();
        },
      },
    ]);
  };

  const typeOptions: Array<{ value: MediaType; label: string; Icon: typeof BookOpen }> = [
    { value: 'book', label: 'Book', Icon: BookOpen },
    { value: 'movie', label: 'Movie', Icon: Clapperboard },
    { value: 'series', label: 'Series', Icon: Tv },
  ];

  return (
    <Modal
      visible={visible}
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
          <Pressable onPress={onClose} hitSlop={10} style={styles.headerSide}>
            <Text style={[styles.cancelText, { color: colors.textSecondary, fontFamily: fontPixel }]}>
              Cancel
            </Text>
          </Pressable>

          <Text style={[styles.headerTitle, { color: colors.textPrimary, fontFamily: fontPixel }]}>
            {existingItem ? 'EDIT ENTRY' : 'ADD TO SHELF'}
          </Text>

          <View style={styles.headerSide} />
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={[styles.label, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              FORMAT
            </Text>
            <View style={styles.typeRow}>
              {typeOptions.map(({ value, label, Icon }) => {
                const selected = type === value;
                return (
                  <Pressable
                    key={value}
                    onPress={() => setType(value)}
                    style={[
                      styles.typeBtn,
                      {
                        backgroundColor: selected ? colors.surfaceLight : colors.surface,
                        borderColor: colors.pixelBorder,
                      },
                    ]}
                  >
                    <Icon
                      size={14}
                      color={selected ? colors.textOnLight : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.typeText,
                        {
                          color: selected ? colors.textOnLight : colors.textPrimary,
                          fontFamily: fontPixel,
                        },
                      ]}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              COVER IMAGE (OPTIONAL)
            </Text>
            <View style={styles.coverRow}>
              {coverUri ? (
                <View style={styles.coverPreviewWrap}>
                  <Image
                    source={{ uri: coverUri }}
                    style={[styles.coverThumb, { borderColor: colors.pixelBorder }]}
                    resizeMode="cover"
                  />
                  <Pressable
                    onPress={() => setCoverUri(null)}
                    style={[
                      styles.removeCoverBtn,
                      { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                    ]}
                  >
                    <X size={13} color={colors.textPrimary} />
                  </Pressable>
                </View>
              ) : null}

              <Pressable
                onPress={handlePickCover}
                style={[
                  styles.pickCoverBtn,
                  { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                ]}
              >
                <ImagePlus size={18} color={colors.accent} strokeWidth={2} />
                <View style={styles.pickCoverTextCol}>
                  <Text
                    style={[
                      styles.pickCoverTitle,
                      { color: colors.textPrimary, fontFamily: fontPixel },
                    ]}
                  >
                    {coverUri ? 'Change Cover' : 'Upload Cover'}
                  </Text>
                  <Text style={[styles.pickCoverHint, { color: colors.textSecondary }]}>
                    Blank uses a retro forest cover
                  </Text>
                </View>
              </Pressable>
            </View>

            <Text style={[styles.label, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              TITLE
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={type === 'book' ? 'e.g., Piranesi' : 'e.g., My Neighbor Totoro'}
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.pixelBorder,
                  color: colors.textPrimary,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              {type === 'book' ? 'AUTHOR' : 'DIRECTOR / CREATOR'}
            </Text>
            <TextInput
              value={creator}
              onChangeText={setCreator}
              placeholder={type === 'book' ? 'e.g., Susanna Clarke' : 'e.g., Hayao Miyazaki'}
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.pixelBorder,
                  color: colors.textPrimary,
                },
              ]}
            />

            <View style={styles.dateLabelRow}>
              <Text
                style={[
                  styles.label,
                  { color: colors.surfaceLight, fontFamily: fontPixel, marginBottom: 0 },
                ]}
              >
                COMPLETION DATE
              </Text>
              <Pressable onPress={() => setCompletedDate(getTodayDateString())} hitSlop={8}>
                <Text
                  style={[styles.todayShortcut, { color: colors.accent, fontFamily: fontPixel }]}
                >
                  Set Today
                </Text>
              </Pressable>
            </View>
            <TextInput
              value={completedDate}
              onChangeText={setCompletedDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.pixelBorder,
                  color: colors.textPrimary,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              RATING
            </Text>
            <View
              style={[
                styles.ratingCard,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((value) => {
                  const filled = value <= rating;
                  return (
                    <Pressable key={value} onPress={() => setRating(value)} hitSlop={6}>
                      <Star
                        size={26}
                        color={filled ? colors.accentGold : colors.textMuted}
                        fill={filled ? colors.accentGold : 'transparent'}
                        strokeWidth={1.8}
                      />
                    </Pressable>
                  );
                })}
              </View>
              <Text
                style={[styles.ratingValue, { color: colors.accentGold, fontFamily: fontPixel }]}
              >
                {rating}/5
              </Text>
            </View>

            {/* Book Multi-Quote Section vs. Movie/Series Single Line */}
            {type === 'book' ? (
              <View style={styles.quotesSection}>
                <View style={styles.quoteLabelRow}>
                  <Quote size={13} color={colors.accent} strokeWidth={2.2} />
                  <Text
                    style={[
                      styles.label,
                      { color: colors.surfaceLight, fontFamily: fontPixel, marginBottom: 0 },
                    ]}
                  >
                    BOOK QUOTES ({bookQuotes.length})
                  </Text>
                </View>
                <Text style={[styles.quoteSubHint, { color: colors.textSecondary }]}>
                  Add multiple passages with optional page numbers. All quotes appear in Insights.
                </Text>

                {/* Added Quotes List */}
                {bookQuotes.length > 0 ? (
                  <View style={styles.addedQuotesList}>
                    {bookQuotes.map((q, idx) => (
                      <View
                        key={`${idx}-${q.quote_text.slice(0, 12)}`}
                        style={[
                          styles.addedQuoteItem,
                          { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
                        ]}
                      >
                        <View style={styles.addedQuoteTextCol}>
                          <Text style={[styles.addedQuoteBody, { color: colors.textOnLight }]}>
                            “{q.quote_text}”
                          </Text>
                          {q.page_number ? (
                            <View
                              style={[
                                styles.pagePill,
                                {
                                  backgroundColor: colors.surface,
                                  borderColor: colors.pixelBorder,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.pagePillText,
                                  { color: colors.accent, fontFamily: fontPixel },
                                ]}
                              >
                                {formatPageBadge(q.page_number)}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        <Pressable
                          onPress={() => handleRemoveBookQuote(idx)}
                          hitSlop={8}
                          style={styles.removeQuoteBtn}
                          accessibilityLabel="Remove quote"
                        >
                          <X size={15} color={colors.textOnLight} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                ) : null}

                {/* Add New Quote Composer */}
                <View
                  style={[
                    styles.quoteComposerBox,
                    { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                  ]}
                >
                  <TextInput
                    value={draftQuoteText}
                    onChangeText={setDraftQuoteText}
                    placeholder="Paste a memorable book passage..."
                    placeholderTextColor={colors.textMuted}
                    multiline
                    textAlignVertical="top"
                      style={[
                        styles.composerQuoteInput,
                        {
                          backgroundColor: colors.surfaceInput,
                          borderColor: colors.pixelBorder,
                          color: colors.textPrimary,
                        },
                      ]}
                    />

                    <View style={styles.composerBottomRow}>
                      <TextInput
                        value={draftPageNumber}
                        onChangeText={setDraftPageNumber}
                        placeholder="Page (e.g. 42)"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="default"
                        style={[
                          styles.composerPageInput,
                          {
                            backgroundColor: colors.surfaceInput,
                            borderColor: colors.pixelBorder,
                            color: colors.textPrimary,
                            fontFamily: fontPixel,
                          },
                        ]}
                      />

                      <Pressable
                        onPress={handleAddBookQuote}
                        style={({ pressed }) => [
                          styles.addQuoteBtn,
                          {
                            backgroundColor: draftQuoteText.trim()
                              ? colors.primary
                              : colors.surfaceElevated,
                            borderColor: colors.pixelBorder,
                            opacity: pressed ? 0.85 : 1,
                          },
                        ]}
                      >
                        <Plus
                          size={14}
                          color={draftQuoteText.trim() ? colors.primaryText : colors.textSecondary}
                          strokeWidth={2.6}
                        />
                        <Text
                          style={[
                            styles.addQuoteBtnText,
                            {
                              color: draftQuoteText.trim()
                                ? colors.primaryText
                                : colors.textSecondary,
                              fontFamily: fontPixel,
                            },
                          ]}
                        >
                          Add Quote
                        </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ) : (
              <>
                <View style={styles.quoteLabelRow}>
                  <Quote size={13} color={colors.accent} strokeWidth={2.2} />
                  <Text
                    style={[
                      styles.label,
                      { color: colors.surfaceLight, fontFamily: fontPixel, marginBottom: 0 },
                    ]}
                  >
                    FAVORITE LINE / QUOTE
                  </Text>
                </View>
                <Text style={[styles.quoteSubHint, { color: colors.textSecondary }]}>
                  Saved lines appear in your Insights Quotes Jar.
                </Text>
                <TextInput
                  value={screenQuote}
                  onChangeText={setScreenQuote}
                  placeholder="Paste a line that stayed with you..."
                  placeholderTextColor={colors.textMuted}
                  multiline
                  textAlignVertical="top"
                  style={[
                    styles.multilineInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.pixelBorder,
                      color: colors.textPrimary,
                    },
                  ]}
                />
              </>
            )}

            <Text style={[styles.label, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              NOTES (OPTIONAL)
            </Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Brief reflections..."
              placeholderTextColor={colors.textMuted}
              multiline
              textAlignVertical="top"
              style={[
                styles.notesInput,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.pixelBorder,
                  color: colors.textPrimary,
                },
              ]}
            />

            <Pressable
              onPress={handleSavePress}
              disabled={saving}
              style={[
                styles.saveBtn,
                {
                  backgroundColor: colors.primary,
                  borderColor: colors.pixelBorder,
                  opacity: saving ? 0.65 : 1,
                },
              ]}
            >
              <Text style={[styles.saveBtnText, { color: colors.primaryText, fontFamily: fontPixel }]}>
                {saving ? 'Saving...' : 'Save Entry'}
              </Text>
            </Pressable>

            {existingItem && onDelete ? (
              <Pressable
                onPress={handleDeletePress}
                style={[
                  styles.deleteButton,
                  { backgroundColor: colors.dangerSoft, borderColor: colors.pixelBorder },
                ]}
              >
                <Trash2 size={16} color={colors.danger} />
                <Text style={[styles.deleteText, { color: colors.danger, fontFamily: fontPixel }]}>
                  Remove from Shelf
                </Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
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
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 3,
  },
  headerSide: { minWidth: 64 },
  cancelText: { fontSize: 13, fontWeight: '700' },
  headerTitle: { fontSize: 14, fontWeight: '700', letterSpacing: 1 },
  content: { padding: 16, paddingBottom: 42 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 8 },
  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  typeText: { fontSize: 12, fontWeight: '700' },
  coverRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  coverPreviewWrap: { position: 'relative' },
  coverThumb: { width: 62, height: 88, borderRadius: 6, borderWidth: 2 },
  removeCoverBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickCoverBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  pickCoverTextCol: { flex: 1 },
  pickCoverTitle: { fontSize: 13, fontWeight: '700' },
  pickCoverHint: { fontSize: 12, marginTop: 2 },
  input: {
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    marginBottom: 16,
  },
  dateLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  todayShortcut: { fontSize: 11, fontWeight: '700' },
  ratingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 18,
  },
  starsRow: { flexDirection: 'row', gap: 10 },
  ratingValue: { fontSize: 14, fontWeight: '700' },
  quotesSection: { marginBottom: 18 },
  quoteLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  quoteSubHint: { fontSize: 12, marginBottom: 10 },
  addedQuotesList: { gap: 8, marginBottom: 10 },
  addedQuoteItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: 11,
  },
  addedQuoteTextCol: { flex: 1, gap: 6 },
  addedQuoteBody: { fontSize: 13, lineHeight: 19, fontStyle: 'italic' },
  pagePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  pagePillText: { fontSize: 10, fontWeight: '700' },
  removeQuoteBtn: { padding: 2 },
  quoteComposerBox: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: 12,
    gap: 10,
  },
  composerQuoteInput: {
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    lineHeight: 20,
    minHeight: 74,
  },
  composerBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  composerPageInput: {
    flex: 1,
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 12,
  },
  addQuoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  addQuoteBtnText: { fontSize: 12, fontWeight: '700' },
  multilineInput: {
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    lineHeight: 22,
    minHeight: 90,
    marginBottom: 16,
  },
  notesInput: {
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    lineHeight: 21,
    minHeight: 74,
    marginBottom: 20,
  },
  saveBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    marginBottom: 12,
  },
  saveBtnText: { fontSize: 14, fontWeight: '700' },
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
