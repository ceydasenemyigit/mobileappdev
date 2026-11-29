import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, X } from 'lucide-react-native';

import { PixelCompanion } from '@/components/PixelArt';
import { useCompanion } from '@/context/CompanionContext';
import { useAppTheme } from '@/theme';
import { COMPANION_AVATARS, type CompanionAvatar } from '@/types';

interface CompanionPickerModalProps {
  visible: boolean;
  onClose: () => void;
}

export function CompanionPickerModal({ visible, onClose }: CompanionPickerModalProps) {
  const { colors, fontPixel } = useAppTheme();
  const { avatar, selectAvatar } = useCompanion();

  const handleChoose = async (next: CompanionAvatar) => {
    await selectAvatar(next);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
          ]}
        >
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: colors.surfaceLight, fontFamily: fontPixel }]}>
              CHOOSE COMPANION
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={[
                styles.closeBtn,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.pixelBorder },
              ]}
            >
              <X size={16} color={colors.textPrimary} />
            </Pressable>
          </View>

          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Pick your pixel woodland friend to sit with you across DailyDiary.
          </Text>

          <View style={styles.grid}>
            {COMPANION_AVATARS.map((item) => {
              const selected = avatar === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => handleChoose(item.id)}
                  style={[
                    styles.avatarTile,
                    {
                      backgroundColor: selected ? colors.surfaceLight : colors.surfaceElevated,
                      borderColor: colors.pixelBorder,
                    },
                  ]}
                >
                  {selected ? (
                    <View
                      style={[
                        styles.checkMark,
                        { backgroundColor: colors.primary, borderColor: colors.pixelBorder },
                      ]}
                    >
                      <Check size={10} color={colors.primaryText} strokeWidth={3} />
                    </View>
                  ) : null}

                  <PixelCompanion avatar={item.id} variant="sitting" size={50} />
                  <Text
                    style={[
                      styles.avatarLabel,
                      {
                        color: selected ? colors.textOnLight : colors.textPrimary,
                        fontFamily: fontPixel,
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                  <Text
                    style={[
                      styles.avatarTagline,
                      { color: selected ? colors.textMutedOnLight : colors.textSecondary },
                    ]}
                  >
                    {item.tagline}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 16, 10, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 10,
    borderWidth: 3,
    borderBottomWidth: 5,
    padding: 16,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 5,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  avatarTile: {
    width: '47.5%',
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 5,
    position: 'relative',
  },
  checkMark: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  avatarTagline: {
    fontSize: 10,
  },
});
