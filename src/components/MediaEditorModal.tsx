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
import { BookOpen, Film, ImagePlus, Quote, Star, Trash2, Tv, X } from 'lucide-react-native';

import { useAppLock } from '@/components/LockScreen';
import { getTodayDateString } from '@/db/database';
import { useAppTheme } from '@/theme';
import type { CreateMediaItemInput, MediaItem, MediaType } from '@/types';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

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
  const { colors } = useAppTheme();
  const { suppressNextLock } = useAppLock();

  const [type, setType] = useState<MediaType>(defaultType);
  const [title, setTitle] = useState('');
  const [creator, setCreator] = useState('');
  const [completedDate, setCompletedDate] = useState(getTodayDateString());
  const [rating, setRating] = useState(5);
  const [coverUri, setCoverUri] = useState<string | null>(null);
  const [favoriteQuote, setFavoriteQuote] = useState('');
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
        setFavoriteQuote(existingItem.favorite_quote ?? '');
        setNotes(existingItem.notes ?? '');
      } else {
        setType(defaultType);
        setTitle('');
        setCreator('');
        setCompletedDate(getTodayDateString());
        setRating(4);
        setCoverUri(null);
        setFavoriteQuote('');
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
      Alert.alert('Invalid Date', 'Please use YYYY-MM-DD format (for example, 2026-11-27).');
      return;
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
          favorite_quote: favoriteQuote.trim() || null,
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
    { value: 'movie', label: 'Movie', Icon: Film },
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
        style={[styles.safeArea, { backgroundColor: colors.surface }]}
        edges={['top', 'bottom']}
      >
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose} hitSlop={10} style={styles.headerSide}>
            <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Cancel</Text>
          </Pressable>

          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            {existingItem ? 'Edit Archive Entry' : 'Add to Shelf'}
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
            {/* Type Segmented Picker */}
            <Text style={[styles.label, { color: colors.textSecondary }]}>FORMAT</Text>
            <View style={styles.typeRow}>
              {typeOptions.map(({ value, label, Icon }) => {
                const selected = type === value;
                return (
                  <Pressable
                    key={value}
                    onPress={() => setType(value)}
                    style={[
                      styles.typePill,
                      {
                        backgroundColor: selected ? colors.espresso : colors.background,
                        borderColor: selected ? colors.espresso : colors.border,
                      },
                    ]}
                  >
                    <Icon
                      size={15}
                      color={selected ? colors.espressoText : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.typeText,
                        { color: selected ? colors.espressoText : colors.textPrimary },
                      ]}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Cover Art Picker */}
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              COVER IMAGE (OPTIONAL)
            </Text>
            <View style={styles.coverRow}>
              {coverUri ? (
                <View style={styles.coverPreviewWrap}>
                  <Image source={{ uri: coverUri }} style={styles.coverThumb} resizeMode="cover" />
                  <Pressable
                    onPress={() => setCoverUri(null)}
                    style={[styles.removeCoverBtn, { backgroundColor: colors.surface }]}
                    accessibilityLabel="Remove cover image"
                  >
                    <X size={14} color={colors.espresso} />
                  </Pressable>
                </View>
              ) : null}

              <Pressable
                onPress={handlePickCover}
                style={({ pressed }) => [
                  styles.pickCoverBtn,
                  {
                    backgroundColor: pressed ? colors.caramelSoft : colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                <ImagePlus size={18} color={colors.espresso} strokeWidth={1.9} />
                <View style={styles.pickCoverTextCol}>
                  <Text style={[styles.pickCoverTitle, { color: colors.textPrimary }]}>
                    {coverUri ? 'Change Cover Image' : 'Upload Book Cover or Poster'}
                  </Text>
                  <Text style={[styles.pickCoverHint, { color: colors.textSecondary }]}>
                    Leave blank for a cozy caramel/espresso cover
                  </Text>
                </View>
              </Pressable>
            </View>

            {/* Title & Creator */}
            <Text style={[styles.label, { color: colors.textSecondary }]}>TITLE</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={type === 'book' ? 'e.g., Piranesi' : 'e.g., Past Lives'}
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {type === 'book' ? 'AUTHOR' : 'DIRECTOR / CREATOR'}
            </Text>
            <TextInput
              value={creator}
              onChangeText={setCreator}
              placeholder={type === 'book' ? 'e.g., Susanna Clarke' : 'e.g., Celine Song'}
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />

            {/* Completion Date */}
            <View style={styles.dateLabelRow}>
              <Text style={[styles.label, { color: colors.textSecondary, marginBottom: 0 }]}>
                COMPLETION DATE
              </Text>
              <Pressable onPress={() => setCompletedDate(getTodayDateString())} hitSlop={8}>
                <Text style={[styles.todayShortcut, { color: colors.espresso }]}>Set Today</Text>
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
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />

            {/* Interactive 1–5 Star Rating */}
            <Text style={[styles.label, { color: colors.textSecondary }]}>RATING</Text>
            <View
              style={[
                styles.ratingCard,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((value) => {
                  const filled = value <= rating;
                  return (
                    <Pressable
                      key={value}
                      onPress={() => setRating(value)}
                      hitSlop={6}
                      accessibilityLabel={`Rate ${value} out of 5 stars`}
                    >
                      <Star
                        size={28}
                        color={filled ? colors.espresso : colors.caramel}
                        fill={filled ? colors.espresso : 'transparent'}
                        strokeWidth={1.8}
                      />
                    </Pressable>
                  );
                })}
              </View>
              <Text style={[styles.ratingValue, { color: colors.textPrimary }]}>{rating} / 5</Text>
            </View>

            {/* Favorite Quote */}
            <View style={styles.quoteLabelRow}>
              <Quote size={13} color={colors.espresso} strokeWidth={2.2} />
              <Text style={[styles.label, { color: colors.textPrimary, marginBottom: 0 }]}>
                FAVORITE QUOTE / LINE
              </Text>
            </View>
            <Text style={[styles.quoteSubHint, { color: colors.textSecondary }]}>
              Saved quotes appear in your Home “Daily Quote” banner and Quotes Jar.
            </Text>
            <TextInput
              value={favoriteQuote}
              onChangeText={setFavoriteQuote}
              placeholder="Paste a passage or line that stayed with you..."
              placeholderTextColor={colors.textMuted}
              multiline
              textAlignVertical="top"
              style={[
                styles.multilineInput,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />

            {/* Optional Personal Notes */}
            <Text style={[styles.label, { color: colors.textSecondary }]}>NOTES (OPTIONAL)</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Brief reflections or why you loved it..."
              placeholderTextColor={colors.textMuted}
              multiline
              textAlignVertical="top"
              style={[
                styles.notesInput,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />

            {/* Full-Width Pill Save CTA */}
            <Pressable
              onPress={handleSavePress}
              disabled={saving}
              style={({ pressed }) => [
                styles.savePillBtn,
                { backgroundColor: colors.espresso, opacity: saving || pressed ? 0.82 : 1 },
              ]}
            >
              <Text style={[styles.savePillText, { color: colors.espressoText }]}>
                {saving ? 'Saving...' : existingItem ? 'Save Changes' : 'Save to Shelf'}
              </Text>
            </Pressable>

            {existingItem && onDelete ? (
              <Pressable
                onPress={handleDeletePress}
                style={({ pressed }) => [
                  styles.deleteButton,
                  {
                    backgroundColor: pressed ? colors.dangerSoft : 'transparent',
                    borderColor: colors.border,
                  },
                ]}
              >
                <Trash2 size={16} color={colors.danger} />
                <Text style={[styles.deleteText, { color: colors.danger }]}>Remove from Shelf</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerSide: {
    minWidth: 64,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  content: {
    padding: 18,
    paddingBottom: 42,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.3,
    marginBottom: 8,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  typePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: 1,
  },
  typeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  coverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  coverPreviewWrap: {
    position: 'relative',
  },
  coverThumb: {
    width: 64,
    height: 92,
    borderRadius: 12,
  },
  removeCoverBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickCoverBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingHorizontal: 14,
    paddingVertical: 16,
  },
  pickCoverTextCol: {
    flex: 1,
  },
  pickCoverTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  pickCoverHint: {
    fontSize: 12,
    marginTop: 2,
  },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 18,
  },
  dateLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  todayShortcut: {
    fontSize: 12,
    fontWeight: '700',
  },
  ratingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 20,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  ratingValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  quoteLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  quoteSubHint: {
    fontSize: 12,
    marginBottom: 8,
  },
  multilineInput: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    lineHeight: 22,
    minHeight: 100,
    marginBottom: 18,
  },
  notesInput: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    lineHeight: 21,
    minHeight: 82,
    marginBottom: 22,
  },
  savePillBtn: {
    width: '100%',
    paddingVertical: 15,
    borderRadius: 999,
    alignItems: 'center',
    marginBottom: 12,
  },
  savePillText: {
    fontSize: 15,
    fontWeight: '700',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 13,
  },
  deleteText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
