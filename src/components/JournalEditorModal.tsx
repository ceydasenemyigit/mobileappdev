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
import { ImagePlus, Trash2, X } from 'lucide-react-native';

import { useAppLock } from '@/components/LockScreen';
import { formatDisplayDate } from '@/db/database';
import { useAppTheme } from '@/theme';
import {
  MOOD_OPTIONS,
  type DateString,
  type JournalEntry,
  type MoodRating,
  type UpsertJournalEntryInput,
} from '@/types';

interface JournalEditorModalProps {
  visible: boolean;
  date: DateString;
  existingEntry: JournalEntry | null;
  onClose: () => void;
  onSave: (input: UpsertJournalEntryInput) => Promise<void>;
  onDelete?: (id: number) => Promise<void>;
}

export function JournalEditorModal({
  visible,
  date,
  existingEntry,
  onClose,
  onSave,
  onDelete,
}: JournalEditorModalProps) {
  const { colors, fontPixel } = useAppTheme();
  const { suppressNextLock } = useAppLock();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<MoodRating>(4);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setTitle(existingEntry?.title ?? '');
      setContent(existingEntry?.content ?? '');
      setMood(existingEntry?.mood ?? 4);
      setPhotoUri(existingEntry?.photo_uri ?? null);
    }
  }, [existingEntry, visible]);

  const handlePickPhoto = async () => {
    suppressNextLock();
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permission Needed',
        'Please allow photo library access in settings to attach a memory photo.'
      );
      return;
    }

    suppressNextLock();
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 10],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleSavePress = async () => {
    if (!title.trim() && !content.trim()) {
      Alert.alert('Empty Entry', 'Write a title or a few thoughts about your day before saving.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        date,
        title: title.trim() || 'Forest Note',
        content: content.trim(),
        mood,
        photo_uri: photoUri,
      });
      onClose();
    } catch (error) {
      console.error('Failed to save journal entry:', error);
      Alert.alert('Could Not Save', 'Something went wrong while saving your journal entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePress = () => {
    if (!existingEntry || !onDelete) {
      return;
    }
    Alert.alert('Delete Journal Entry', 'Remove this diary entry permanently?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await onDelete(existingEntry.id);
          onClose();
        },
      },
    ]);
  };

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
          <Pressable onPress={onClose} hitSlop={10} style={styles.headerSideButton}>
            <Text style={[styles.cancelText, { color: colors.textSecondary, fontFamily: fontPixel }]}>
              Cancel
            </Text>
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={[styles.headerKicker, { color: colors.accent, fontFamily: fontPixel }]}>
              MY DAY
            </Text>
            <Text style={[styles.headerDate, { color: colors.textPrimary, fontFamily: fontPixel }]}>
              {formatDisplayDate(date)}
            </Text>
          </View>

          <View style={styles.headerSideButton} />
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={[styles.sectionLabel, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              MOOD
            </Text>
            <View style={styles.moodRow}>
              {MOOD_OPTIONS.map((option) => {
                const selected = mood === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => setMood(option.value)}
                    style={[
                      styles.moodChip,
                      {
                        backgroundColor: selected ? option.color : colors.surface,
                        borderColor: colors.pixelBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.moodNumber,
                        {
                          color: selected ? '#111611' : colors.textPrimary,
                          fontFamily: fontPixel,
                        },
                      ]}
                    >
                      {option.value}
                    </Text>
                    <Text
                      style={[
                        styles.moodLabel,
                        {
                          color: selected ? '#111611' : colors.textSecondary,
                          fontFamily: fontPixel,
                        },
                      ]}
                    >
                      {option.shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View
              style={[
                styles.titleBanner,
                { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
              ]}
            >
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Entry Title"
                placeholderTextColor={colors.textMutedOnLight}
                style={[styles.titleInput, { color: colors.textOnLight, fontFamily: fontPixel }]}
                maxLength={120}
              />
            </View>

            <View
              style={[
                styles.editorCard,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              <TextInput
                value={content}
                onChangeText={setContent}
                placeholder="Write something..."
                placeholderTextColor={colors.textMuted}
                multiline
                textAlignVertical="top"
                style={[styles.contentInput, { color: colors.textPrimary }]}
              />
            </View>

            <View style={styles.photoSection}>
              {photoUri ? (
                <View style={[styles.photoPreviewCard, { borderColor: colors.pixelBorder }]}>
                  <Image source={{ uri: photoUri }} style={styles.photoPreview} resizeMode="cover" />
                  <Pressable
                    onPress={() => setPhotoUri(null)}
                    style={[
                      styles.removePhotoBtn,
                      { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                    ]}
                    accessibilityLabel="Remove photo"
                  >
                    <X size={16} color={colors.textPrimary} />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={handlePickPhoto}
                  style={[
                    styles.addPhotoButton,
                    { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                  ]}
                >
                  <ImagePlus size={18} color={colors.accent} strokeWidth={2} />
                  <Text
                    style={[
                      styles.addPhotoText,
                      { color: colors.textSecondary, fontFamily: fontPixel },
                    ]}
                  >
                    Attach a photo memory
                  </Text>
                </Pressable>
              )}
            </View>

            <Pressable
              onPress={handleSavePress}
              disabled={saving}
              style={[
                styles.submitBtn,
                {
                  backgroundColor: colors.primary,
                  borderColor: colors.pixelBorder,
                  opacity: saving ? 0.65 : 1,
                },
              ]}
            >
              <Text style={[styles.submitText, { color: colors.primaryText, fontFamily: fontPixel }]}>
                {saving ? 'Saving...' : 'Submit'}
              </Text>
            </Pressable>

            {existingEntry && onDelete ? (
              <Pressable
                onPress={handleDeletePress}
                style={[
                  styles.deleteButton,
                  { backgroundColor: colors.dangerSoft, borderColor: colors.pixelBorder },
                ]}
              >
                <Trash2 size={16} color={colors.danger} />
                <Text style={[styles.deleteText, { color: colors.danger, fontFamily: fontPixel }]}>
                  Delete Entry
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
    paddingVertical: 12,
    borderBottomWidth: 3,
  },
  headerSideButton: { minWidth: 64 },
  cancelText: { fontSize: 13, fontWeight: '700' },
  headerCenter: { alignItems: 'center' },
  headerKicker: { fontSize: 10, fontWeight: '700', letterSpacing: 1.5 },
  headerDate: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  sectionLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 8 },
  moodRow: { flexDirection: 'row', gap: 6, marginBottom: 18 },
  moodChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  moodNumber: { fontSize: 14, fontWeight: '700' },
  moodLabel: { fontSize: 9, fontWeight: '700', marginTop: 2 },
  titleBanner: {
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 10,
  },
  titleInput: { fontSize: 16, fontWeight: '700' },
  editorCard: {
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: 14,
    marginBottom: 16,
  },
  contentInput: { fontSize: 15, lineHeight: 24, minHeight: 200 },
  photoSection: { marginBottom: 18 },
  addPhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingVertical: 14,
  },
  addPhotoText: { fontSize: 12, fontWeight: '700' },
  photoPreviewCard: { borderRadius: 8, borderWidth: 2, overflow: 'hidden', position: 'relative' },
  photoPreview: { width: '100%', height: 180 },
  removePhotoBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    marginBottom: 12,
  },
  submitText: { fontSize: 14, fontWeight: '700' },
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
