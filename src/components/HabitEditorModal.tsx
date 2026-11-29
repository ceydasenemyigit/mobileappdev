import React, { useEffect, useState } from 'react';
import {
  Alert,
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
import { Check, Trash2 } from 'lucide-react-native';

import { HABIT_ICON_PICKER_LIST, HabitIcon } from '@/components/HabitIcon';
import { HabitColorPresets, useAppTheme } from '@/theme';
import type { CreateHabitInput, Habit } from '@/types';

interface HabitEditorModalProps {
  visible: boolean;
  existingHabit: Habit | null;
  initialPreset?: { name: string; icon: string; color: string } | null;
  onClose: () => void;
  onSave: (input: CreateHabitInput, editingId?: number) => Promise<void>;
  onDelete?: (id: number) => Promise<void>;
}

export function HabitEditorModal({
  visible,
  existingHabit,
  initialPreset,
  onClose,
  onSave,
  onDelete,
}: HabitEditorModalProps) {
  const { colors, fontPixel } = useAppTheme();

  const [name, setName] = useState('');
  const [icon, setIcon] = useState<string>('Book');
  const [color, setColor] = useState<string>(HabitColorPresets[0]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      if (existingHabit) {
        setName(existingHabit.name);
        setIcon(existingHabit.icon);
        setColor(existingHabit.color);
      } else if (initialPreset) {
        setName(initialPreset.name);
        setIcon(initialPreset.icon);
        setColor(initialPreset.color);
      } else {
        setName('');
        setIcon('Book');
        setColor(HabitColorPresets[0]);
      }
    }
  }, [existingHabit, initialPreset, visible]);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Habit Name Required', 'Give your habit a short, clear name.');
      return;
    }

    setSaving(true);
    try {
      await onSave({ name: name.trim(), icon, color }, existingHabit?.id);
      onClose();
    } catch (error) {
      console.error('Failed to save habit:', error);
      Alert.alert('Save Error', 'Unable to save this habit right now.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!existingHabit || !onDelete) {
      return;
    }
    Alert.alert(
      'Delete Habit',
      `Delete "${existingHabit.name}" and its entire check-in history?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await onDelete(existingHabit.id);
            onClose();
          },
        },
      ]
    );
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
            {existingHabit ? 'EDIT HABIT' : 'NEW HABIT'}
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
            {/* Preview Banner */}
            <View
              style={[
                styles.previewCard,
                { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
              ]}
            >
              <View
                style={[
                  styles.previewBadge,
                  { backgroundColor: color, borderColor: colors.pixelBorder },
                ]}
              >
                <HabitIcon name={icon} size={22} color="#FFFFFF" />
              </View>
              <View style={styles.previewMeta}>
                <Text
                  style={[
                    styles.previewKicker,
                    { color: colors.textMutedOnLight, fontFamily: fontPixel },
                  ]}
                >
                  QUEST PREVIEW
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.previewTitle, { color: colors.textOnLight, fontFamily: fontPixel }]}
                >
                  {name.trim() || 'Morning Reading'}
                </Text>
              </View>
            </View>

            {/* Name */}
            <Text style={[styles.label, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              HABIT NAME
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g., Read 20 pages, Forest walk..."
              placeholderTextColor={colors.textMuted}
              maxLength={48}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.pixelBorder,
                  color: colors.textPrimary,
                },
              ]}
            />

            {/* Color Swatches */}
            <Text style={[styles.label, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              WOODLAND COLOR
            </Text>
            <View style={styles.colorGrid}>
              {HabitColorPresets.map((hex) => {
                const selected = color === hex;
                return (
                  <Pressable
                    key={hex}
                    onPress={() => setColor(hex)}
                    style={[
                      styles.colorSwatch,
                      {
                        backgroundColor: hex,
                        borderColor: selected ? '#FFFFFF' : colors.pixelBorder,
                      },
                    ]}
                  >
                    {selected ? <Check size={18} color="#FFFFFF" strokeWidth={3} /> : null}
                  </Pressable>
                );
              })}
            </View>

            {/* Icon Grid */}
            <Text style={[styles.label, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              ICON
            </Text>
            <View
              style={[
                styles.iconGridCard,
                { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
              ]}
            >
              {HABIT_ICON_PICKER_LIST.map((iconName) => {
                const selected = icon === iconName;
                return (
                  <Pressable
                    key={iconName}
                    onPress={() => setIcon(iconName)}
                    style={[
                      styles.iconTile,
                      {
                        backgroundColor: selected ? color : colors.surfaceElevated,
                        borderColor: colors.pixelBorder,
                      },
                    ]}
                  >
                    <HabitIcon
                      name={iconName}
                      size={20}
                      color={selected ? '#FFFFFF' : colors.textSecondary}
                    />
                  </Pressable>
                );
              })}
            </View>

            {/* Save Button */}
            <Pressable
              onPress={handleSave}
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
                {saving ? 'Saving...' : existingHabit ? 'Save Habit' : 'Create Habit'}
              </Text>
            </Pressable>

            {existingHabit && onDelete ? (
              <Pressable
                onPress={handleDelete}
                style={[
                  styles.deleteButton,
                  { backgroundColor: colors.dangerSoft, borderColor: colors.pixelBorder },
                ]}
              >
                <Trash2 size={16} color={colors.danger} />
                <Text style={[styles.deleteText, { color: colors.danger, fontFamily: fontPixel }]}>
                  Delete Habit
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
  content: { padding: 16, paddingBottom: 40 },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 5,
    padding: 14,
    marginBottom: 20,
  },
  previewBadge: {
    width: 46,
    height: 46,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewMeta: { flex: 1 },
  previewKicker: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2, marginBottom: 2 },
  previewTitle: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 8 },
  input: {
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 20,
  },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 22 },
  colorSwatch: {
    width: 40,
    height: 40,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGridCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    padding: 12,
    marginBottom: 22,
  },
  iconTile: {
    width: 46,
    height: 46,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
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
