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
import { Trash2 } from 'lucide-react-native';

import { PixelPartyHat } from '@/components/PixelArt';
import { useAppTheme } from '@/theme';
import type { Birthday, CreateBirthdayInput } from '@/types';

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

interface BirthdayEditorModalProps {
  visible: boolean;
  existingBirthday: Birthday | null;
  onClose: () => void;
  onSave: (input: CreateBirthdayInput, editingId?: number) => Promise<void>;
  onDelete?: (id: number) => Promise<void>;
}

export function BirthdayEditorModal({
  visible,
  existingBirthday,
  onClose,
  onSave,
  onDelete,
}: BirthdayEditorModalProps) {
  const { colors, fontPixel } = useAppTheme();

  const [personName, setPersonName] = useState('');
  const [birthMonth, setBirthMonth] = useState(1);
  const [birthDayText, setBirthDayText] = useState('1');
  const [birthYearText, setBirthYearText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      if (existingBirthday) {
        setPersonName(existingBirthday.person_name);
        setBirthMonth(existingBirthday.birth_month);
        setBirthDayText(String(existingBirthday.birth_day));
        setBirthYearText(existingBirthday.birth_year ? String(existingBirthday.birth_year) : '');
      } else {
        const now = new Date();
        setPersonName('');
        setBirthMonth(now.getMonth() + 1);
        setBirthDayText(String(now.getDate()));
        setBirthYearText('');
      }
    }
  }, [existingBirthday, visible]);

  const handleSave = async () => {
    const cleanName = personName.trim();
    if (!cleanName) {
      Alert.alert('Name Required', 'Enter the person’s name.');
      return;
    }

    const dayNum = Number(birthDayText.trim());
    const maxDay = DAYS_IN_MONTH[birthMonth - 1] ?? 31;
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > maxDay) {
      Alert.alert(
        'Invalid Day',
        `Enter a valid day between 1 and ${maxDay} for ${MONTHS[birthMonth - 1]}.`
      );
      return;
    }

    let parsedYear: number | null = null;
    if (birthYearText.trim().length > 0) {
      const y = Number(birthYearText.trim());
      if (!Number.isInteger(y) || y < 1900 || y > 2100) {
        Alert.alert('Invalid Year', 'Enter a 4-digit birth year or leave it blank.');
        return;
      }
      parsedYear = y;
    }

    setSaving(true);
    try {
      await onSave(
        {
          person_name: cleanName,
          birth_month: birthMonth,
          birth_day: dayNum,
          birth_year: parsedYear,
        },
        existingBirthday?.id
      );
      onClose();
    } catch (error) {
      console.error('Failed to save birthday:', error);
      Alert.alert('Save Error', 'Could not save this birthday.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!existingBirthday || !onDelete) {
      return;
    }
    Alert.alert('Delete Birthday', `Remove ${existingBirthday.person_name}'s birthday?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await onDelete(existingBirthday.id);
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
            {existingBirthday ? 'EDIT BIRTHDAY' : 'ADD BIRTHDAY'}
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
                styles.previewBanner,
                { backgroundColor: colors.accentGold, borderColor: colors.pixelBorder },
              ]}
            >
              <PixelPartyHat size={20} />
              <Text
                numberOfLines={1}
                style={[styles.previewText, { color: colors.textOnLight, fontFamily: fontPixel }]}
              >
                {(personName.trim() || 'SEMA').toUpperCase()}’S BIRTHDAY
              </Text>
            </View>

            <Text style={[styles.label, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              NAME
            </Text>
            <TextInput
              value={personName}
              onChangeText={setPersonName}
              placeholder="e.g., Sema, Alex, Mom..."
              placeholderTextColor={colors.textMuted}
              maxLength={40}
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
              MONTH
            </Text>
            <View style={styles.monthsGrid}>
              {MONTHS.map((label, idx) => {
                const mNum = idx + 1;
                const active = birthMonth === mNum;
                return (
                  <Pressable
                    key={label}
                    onPress={() => setBirthMonth(mNum)}
                    style={[
                      styles.monthChip,
                      {
                        backgroundColor: active ? colors.surfaceLight : colors.surface,
                        borderColor: colors.pixelBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.monthChipText,
                        {
                          color: active ? colors.textOnLight : colors.textSecondary,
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

            <View style={styles.dayYearRow}>
              <View style={styles.dayCol}>
                <Text style={[styles.label, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
                  DAY (1–{DAYS_IN_MONTH[birthMonth - 1]})
                </Text>
                <TextInput
                  value={birthDayText}
                  onChangeText={setBirthDayText}
                  keyboardType="number-pad"
                  maxLength={2}
                  placeholder="15"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.pixelBorder,
                      color: colors.textPrimary,
                      fontFamily: fontPixel,
                    },
                  ]}
                />
              </View>

              <View style={styles.yearCol}>
                <Text style={[styles.label, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
                  BIRTH YEAR (OPTIONAL)
                </Text>
                <TextInput
                  value={birthYearText}
                  onChangeText={setBirthYearText}
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholder="e.g. 1998"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.pixelBorder,
                      color: colors.textPrimary,
                      fontFamily: fontPixel,
                    },
                  ]}
                />
              </View>
            </View>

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
                {saving ? 'Saving...' : 'Save Birthday'}
              </Text>
            </Pressable>

            {existingBirthday && onDelete ? (
              <Pressable
                onPress={handleDelete}
                style={[
                  styles.deleteButton,
                  { backgroundColor: colors.dangerSoft, borderColor: colors.pixelBorder },
                ]}
              >
                <Trash2 size={15} color={colors.danger} />
                <Text style={[styles.deleteText, { color: colors.danger, fontFamily: fontPixel }]}>
                  Delete Birthday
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
  previewBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 8,
    borderWidth: 3,
    borderBottomWidth: 5,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 20,
  },
  previewText: { fontSize: 14, fontWeight: '700', letterSpacing: 1 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 8 },
  input: {
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    marginBottom: 18,
  },
  monthsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 18,
  },
  monthChip: {
    width: '23%',
    paddingVertical: 9,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
  },
  monthChipText: { fontSize: 12, fontWeight: '700' },
  dayYearRow: { flexDirection: 'row', gap: 10 },
  dayCol: { flex: 1 },
  yearCol: { flex: 1.3 },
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
