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
import { useAppTheme } from '@/theme';
import type { CreateHabitInput, Habit } from '@/types';

const HABIT_ACCENT_COLORS = [
  { hex: '#6B4E3D', label: 'Espresso' },
  { hex: '#9C6B4E', label: 'Cinnamon' },
  { hex: '#B68D65', label: 'Caramel' },
  { hex: '#8C7262', label: 'Mocha' },
  { hex: '#7D5A4F', label: 'Cocoa' },
  { hex: '#A67B5B', label: 'Hazelnut' },
  { hex: '#5A4235', label: 'Dark Roast' },
  { hex: '#C4A07A', label: 'Honey Oat' },
] as const;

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
  const { colors } = useAppTheme();

  const [name, setName] = useState('');
  const [icon, setIcon] = useState<string>('Book');
  const [color, setColor] = useState<string>('#6B4E3D');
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
        setColor('#6B4E3D');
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
      await onSave(
        {
          name: name.trim(),
          icon,
          color,
        },
        existingHabit?.id
      );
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
        style={[styles.safeArea, { backgroundColor: colors.surface }]}
        edges={['top', 'bottom']}
      >
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose} hitSlop={10} style={styles.headerSide}>
            <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Cancel</Text>
          </Pressable>

          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            {existingHabit ? 'Edit Habit' : 'New Habit'}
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
            {/* Live Preview Card */}
            <View
              style={[
                styles.previewCard,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              <View style={[styles.previewBadge, { backgroundColor: color }]}>
                <HabitIcon name={icon} size={22} color="#FFFDF9" />
              </View>
              <View style={styles.previewMeta}>
                <Text style={[styles.previewKicker, { color: colors.textSecondary }]}>PREVIEW</Text>
                <Text
                  numberOfLines={1}
                  style={[styles.previewTitle, { color: colors.textPrimary }]}
                >
                  {name.trim() || 'Morning Reading'}
                </Text>
              </View>
            </View>

            {/* Name Field */}
            <Text style={[styles.label, { color: colors.textSecondary }]}>HABIT NAME</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g., Read 20 pages, Morning coffee walk..."
              placeholderTextColor={colors.textMuted}
              maxLength={48}
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />

            {/* Accent Color Picker */}
            <Text style={[styles.label, { color: colors.textSecondary }]}>ROAST TONE</Text>
            <View style={styles.colorGrid}>
              {HABIT_ACCENT_COLORS.map((swatch) => {
                const selected = color === swatch.hex;
                return (
                  <Pressable
                    key={swatch.hex}
                    onPress={() => setColor(swatch.hex)}
                    style={[
                      styles.colorSwatch,
                      {
                        backgroundColor: swatch.hex,
                        borderColor: selected ? colors.textPrimary : 'transparent',
                      },
                    ]}
                    accessibilityLabel={`Color ${swatch.label}`}
                  >
                    {selected ? <Check size={18} color="#FFFDF9" strokeWidth={2.8} /> : null}
                  </Pressable>
                );
              })}
            </View>

            {/* Curated Icon Picker */}
            <Text style={[styles.label, { color: colors.textSecondary }]}>ICON</Text>
            <View
              style={[
                styles.iconGridCard,
                { backgroundColor: colors.background, borderColor: colors.border },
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
                        backgroundColor: selected ? color : colors.surface,
                        borderColor: selected ? color : colors.border,
                      },
                    ]}
                    accessibilityLabel={`Icon ${iconName}`}
                  >
                    <HabitIcon
                      name={iconName}
                      size={20}
                      color={selected ? '#FFFDF9' : colors.textPrimary}
                    />
                  </Pressable>
                );
              })}
            </View>

            {/* Full-Width Pill Save CTA */}
            <Pressable
              onPress={handleSave}
              disabled={saving}
              style={({ pressed }) => [
                styles.savePillBtn,
                { backgroundColor: colors.espresso, opacity: saving || pressed ? 0.82 : 1 },
              ]}
            >
              <Text style={[styles.savePillText, { color: colors.espressoText }]}>
                {saving ? 'Saving...' : existingHabit ? 'Save Changes' : 'Create Habit'}
              </Text>
            </Pressable>

            {existingHabit && onDelete ? (
              <Pressable
                onPress={handleDelete}
                style={({ pressed }) => [
                  styles.deleteButton,
                  {
                    backgroundColor: pressed ? colors.dangerSoft : 'transparent',
                    borderColor: colors.border,
                  },
                ]}
              >
                <Trash2 size={16} color={colors.danger} />
                <Text style={[styles.deleteText, { color: colors.danger }]}>Delete Habit</Text>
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
    paddingBottom: 40,
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 22,
  },
  previewBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewMeta: {
    flex: 1,
  },
  previewKicker: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginBottom: 2,
  },
  previewTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.3,
    marginBottom: 10,
  },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    marginBottom: 22,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  colorSwatch: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGridCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 24,
  },
  iconTile: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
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
