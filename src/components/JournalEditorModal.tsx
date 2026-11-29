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
  const { colors } = useAppTheme();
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
        title: title.trim() || 'A quiet note',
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
        style={[styles.safeArea, { backgroundColor: colors.surface }]}
        edges={['top', 'bottom']}
      >
        {/* Top Bar */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose} hitSlop={10} style={styles.headerSideButton}>
            <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Cancel</Text>
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={[styles.headerKicker, { color: colors.textSecondary }]}>MY DAY</Text>
            <Text style={[styles.headerDate, { color: colors.textPrimary }]}>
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
            {/* Mood Picker */}
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>HOW IT FELT</Text>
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
                        backgroundColor: selected ? colors.espresso : colors.background,
                        borderColor: selected ? colors.espresso : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.moodNumber,
                        { color: selected ? colors.espressoText : colors.textPrimary },
                      ]}
                    >
                      {option.value}
                    </Text>
                    <Text
                      style={[
                        styles.moodLabel,
                        { color: selected ? colors.espressoText : colors.textSecondary },
                      ]}
                    >
                      {option.shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Warm Cream Paper Card */}
            <View
              style={[
                styles.paperCard,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Give today a title..."
                placeholderTextColor={colors.textMuted}
                style={[styles.titleInput, { color: colors.textPrimary }]}
                maxLength={120}
              />

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <TextInput
                value={content}
                onChangeText={setContent}
                placeholder="Write freely about how your day unfolded — small moments, conversations, reflections, or wins worth remembering..."
                placeholderTextColor={colors.textMuted}
                multiline
                textAlignVertical="top"
                style={[styles.contentInput, { color: colors.textPrimary }]}
              />
            </View>

            {/* Optional Photo Attachment */}
            <View style={styles.photoSection}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                PHOTO MEMORY (OPTIONAL)
              </Text>

              {photoUri ? (
                <View
                  style={[
                    styles.photoPreviewCard,
                    { backgroundColor: colors.background, borderColor: colors.border },
                  ]}
                >
                  <Image source={{ uri: photoUri }} style={styles.photoPreview} resizeMode="cover" />
                  <Pressable
                    onPress={() => setPhotoUri(null)}
                    style={[styles.removePhotoBtn, { backgroundColor: colors.surface }]}
                    accessibilityLabel="Remove photo"
                  >
                    <X size={16} color={colors.espresso} />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={handlePickPhoto}
                  style={({ pressed }) => [
                    styles.addPhotoButton,
                    {
                      backgroundColor: pressed ? colors.caramelSoft : colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <ImagePlus size={18} color={colors.espresso} strokeWidth={1.9} />
                  <Text style={[styles.addPhotoText, { color: colors.textSecondary }]}>
                    Attach a photo from your day
                  </Text>
                </Pressable>
              )}
            </View>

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
                {saving ? 'Saving Entry...' : 'Save Journal Entry'}
              </Text>
            </Pressable>

            {existingEntry && onDelete ? (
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
                <Text style={[styles.deleteText, { color: colors.danger }]}>Delete Entry</Text>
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
  headerSideButton: {
    minWidth: 64,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerKicker: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.8,
  },
  headerDate: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 40,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.3,
    marginBottom: 10,
  },
  moodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 20,
  },
  moodChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  moodNumber: {
    fontSize: 15,
    fontWeight: '700',
  },
  moodLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  paperCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    marginBottom: 20,
  },
  titleInput: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.2,
    paddingVertical: 4,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  contentInput: {
    fontSize: 15,
    lineHeight: 24,
    minHeight: 200,
  },
  photoSection: {
    marginBottom: 22,
  },
  addPhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingVertical: 16,
  },
  addPhotoText: {
    fontSize: 14,
    fontWeight: '500',
  },
  photoPreviewCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  photoPreview: {
    width: '100%',
    height: 190,
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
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
