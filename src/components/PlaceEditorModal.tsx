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
import { Camera, ImagePlus, Star, Trash2, X } from 'lucide-react-native';

import { useAppLock } from '@/components/LockScreen';
import { getTodayDateString } from '@/db/database';
import { useAppTheme } from '@/theme';
import type { CreatePlaceInput, PlaceItem } from '@/types';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

interface PlaceEditorModalProps {
  visible: boolean;
  existingPlace: PlaceItem | null;
  onClose: () => void;
  onSave: (input: CreatePlaceInput, editingId?: number) => Promise<void>;
  onDelete?: (id: number) => Promise<void>;
}

export function PlaceEditorModal({
  visible,
  existingPlace,
  onClose,
  onSave,
  onDelete,
}: PlaceEditorModalProps) {
  const { colors, fontPixel } = useAppTheme();
  const { suppressNextLock } = useAppLock();

  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [visitDate, setVisitDate] = useState(getTodayDateString());
  const [rating, setRating] = useState(5);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      if (existingPlace) {
        setName(existingPlace.name);
        setLocation(existingPlace.location);
        setVisitDate(existingPlace.visit_date);
        setRating(existingPlace.rating);
        setPhotoUri(existingPlace.photo_uri);
        setNotes(existingPlace.notes ?? '');
      } else {
        setName('');
        setLocation('');
        setVisitDate(getTodayDateString());
        setRating(5);
        setPhotoUri(null);
        setNotes('');
      }
    }
  }, [existingPlace, visible]);

  const handlePickFromGallery = async () => {
    suppressNextLock();
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Needed', 'Allow photo library access to choose a place photo.');
      return;
    }

    suppressNextLock();
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleTakePhoto = async () => {
    suppressNextLock();
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Needed', 'Allow camera access to snap a photo of this place.');
      return;
    }

    suppressNextLock();
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleSavePress = async () => {
    if (!name.trim()) {
      Alert.alert('Place Name Required', 'Enter the name of the cafe, park, city, or spot.');
      return;
    }
    if (!location.trim()) {
      Alert.alert('Location Required', 'Enter the city or neighborhood.');
      return;
    }
    if (!DATE_REGEX.test(visitDate.trim())) {
      Alert.alert('Invalid Date', 'Please use YYYY-MM-DD format (for example, 2026-11-30).');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          location: location.trim(),
          visit_date: visitDate.trim(),
          rating,
          photo_uri: photoUri,
          notes: notes.trim() || null,
        },
        existingPlace?.id
      );
      onClose();
    } catch (error) {
      console.error('Failed to save place:', error);
      Alert.alert('Save Error', 'Unable to save this place right now.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePress = () => {
    if (!existingPlace || !onDelete) {
      return;
    }
    Alert.alert('Remove Place', `Delete "${existingPlace.name}" permanently?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await onDelete(existingPlace.id);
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
          <Pressable onPress={onClose} hitSlop={10} style={styles.headerSide}>
            <Text style={[styles.cancelText, { color: colors.textSecondary, fontFamily: fontPixel }]}>
              Cancel
            </Text>
          </Pressable>

          <Text style={[styles.headerTitle, { color: colors.textPrimary, fontFamily: fontPixel }]}>
            {existingPlace ? 'EDIT PLACE' : 'LOG A PLACE'}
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
            {/* Photo Memory Section (Gallery or Camera) */}
            <Text style={[styles.label, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              PHOTO (OPTIONAL)
            </Text>
            {photoUri ? (
              <View style={[styles.photoPreviewBox, { borderColor: colors.pixelBorder }]}>
                <Image source={{ uri: photoUri }} style={styles.photoPreview} resizeMode="cover" />
                <Pressable
                  onPress={() => setPhotoUri(null)}
                  style={[
                    styles.removePhotoBtn,
                    { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                  ]}
                >
                  <X size={15} color={colors.textPrimary} />
                </Pressable>
              </View>
            ) : null}

            <View style={styles.photoActionsRow}>
              <Pressable
                onPress={handlePickFromGallery}
                style={[
                  styles.photoBtn,
                  { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                ]}
              >
                <ImagePlus size={16} color={colors.accent} />
                <Text
                  style={[styles.photoBtnText, { color: colors.textPrimary, fontFamily: fontPixel }]}
                >
                  Gallery
                </Text>
              </Pressable>

              <Pressable
                onPress={handleTakePhoto}
                style={[
                  styles.photoBtn,
                  { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
                ]}
              >
                <Camera size={16} color={colors.accentGold} />
                <Text
                  style={[styles.photoBtnText, { color: colors.textPrimary, fontFamily: fontPixel }]}
                >
                  Camera
                </Text>
              </Pressable>
            </View>

            <Text style={[styles.label, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              PLACE NAME
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g., Moda Seaside Park, Cozy Book Cafe..."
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
              CITY / LOCATION
            </Text>
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="e.g., Istanbul, Kyoto, Paris..."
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
                VISIT DATE
              </Text>
              <Pressable onPress={() => setVisitDate(getTodayDateString())} hitSlop={8}>
                <Text
                  style={[styles.todayShortcut, { color: colors.accent, fontFamily: fontPixel }]}
                >
                  Set Today
                </Text>
              </Pressable>
            </View>
            <TextInput
              value={visitDate}
              onChangeText={setVisitDate}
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

            <Text style={[styles.label, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              MEMORIES & NOTES (OPTIONAL)
            </Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="What made this place special?"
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
              <Text
                style={[styles.saveBtnText, { color: colors.primaryText, fontFamily: fontPixel }]}
              >
                {saving ? 'Saving...' : 'Save Place'}
              </Text>
            </Pressable>

            {existingPlace && onDelete ? (
              <Pressable
                onPress={handleDeletePress}
                style={[
                  styles.deleteButton,
                  { backgroundColor: colors.dangerSoft, borderColor: colors.pixelBorder },
                ]}
              >
                <Trash2 size={16} color={colors.danger} />
                <Text style={[styles.deleteText, { color: colors.danger, fontFamily: fontPixel }]}>
                  Remove Place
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
  photoPreviewBox: {
    borderRadius: 8,
    borderWidth: 2,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 10,
  },
  photoPreview: { width: '100%', height: 185 },
  removePhotoBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 5,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActionsRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  photoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  photoBtnText: { fontSize: 12, fontWeight: '700' },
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
  notesInput: {
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    lineHeight: 21,
    minHeight: 88,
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
