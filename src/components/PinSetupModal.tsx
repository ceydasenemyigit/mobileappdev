import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Delete, ShieldCheck, ShieldOff } from 'lucide-react-native';

import { useAppTheme } from '@/theme';
import { verifyPinCode } from '@/utils/security';

const PIN_LENGTH = 4;

export type PinModalMode = 'create' | 'change' | 'disable';

type FlowStep = 'verifyCurrent' | 'enterNew' | 'confirmNew';

interface PinSetupModalProps {
  visible: boolean;
  mode: PinModalMode;
  onClose: () => void;
  onSavePin: (pin: string) => Promise<void>;
  onDisablePin: () => Promise<void>;
}

export function PinSetupModal({
  visible,
  mode,
  onClose,
  onSavePin,
  onDisablePin,
}: PinSetupModalProps) {
  const { colors, fontPixel } = useAppTheme();

  const [step, setStep] = useState<FlowStep>('enterNew');
  const [pin, setPin] = useState('');
  const [draftNewPin, setDraftNewPin] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setStep(mode === 'create' ? 'enterNew' : 'verifyCurrent');
      setPin('');
      setDraftNewPin('');
      setErrorMessage(null);
      setIsBusy(false);
    }
  }, [mode, visible]);

  const triggerShake = useCallback(() => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 7, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -7, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 45, useNativeDriver: true }),
    ]).start();
  }, [shakeAnim]);

  const handleCompletePin = useCallback(
    async (completedPin: string) => {
      if (step === 'verifyCurrent') {
        setIsBusy(true);
        const valid = await verifyPinCode(completedPin);
        setIsBusy(false);

        if (!valid) {
          setErrorMessage('Incorrect current PIN.');
          triggerShake();
          setTimeout(() => setPin(''), 180);
          return;
        }

        if (mode === 'disable') {
          setIsBusy(true);
          try {
            await onDisablePin();
            onClose();
          } finally {
            setIsBusy(false);
          }
          return;
        }

        setPin('');
        setErrorMessage(null);
        setStep('enterNew');
        return;
      }

      if (step === 'enterNew') {
        setDraftNewPin(completedPin);
        setPin('');
        setErrorMessage(null);
        setStep('confirmNew');
        return;
      }

      if (completedPin !== draftNewPin) {
        setErrorMessage('PINs did not match.');
        triggerShake();
        setTimeout(() => {
          setPin('');
          setDraftNewPin('');
          setStep('enterNew');
        }, 220);
        return;
      }

      setIsBusy(true);
      try {
        await onSavePin(completedPin);
        onClose();
      } finally {
        setIsBusy(false);
      }
    },
    [draftNewPin, mode, onClose, onDisablePin, onSavePin, step, triggerShake]
  );

  const handleDigit = (digit: string) => {
    if (isBusy || pin.length >= PIN_LENGTH) {
      return;
    }
    setErrorMessage(null);
    const next = pin + digit;
    setPin(next);
    if (next.length === PIN_LENGTH) {
      setTimeout(() => {
        handleCompletePin(next);
      }, 90);
    }
  };

  const handleBackspace = () => {
    if (isBusy || pin.length === 0) {
      return;
    }
    setErrorMessage(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const heading =
    step === 'verifyCurrent'
      ? mode === 'disable'
        ? 'DISABLE PIN'
        : 'VERIFY PIN'
      : step === 'enterNew'
        ? mode === 'change'
          ? 'NEW PIN'
          : 'CREATE PIN'
        : 'CONFIRM PIN';

  const subtitle =
    step === 'verifyCurrent'
      ? mode === 'disable'
        ? 'Enter current PIN to turn off App Lock'
        : 'Enter your existing 4-digit PIN first'
      : step === 'enterNew'
        ? 'Choose 4 digits to protect DailyDiary'
        : 'Re-enter your new 4-digit PIN';

  const keypadRows = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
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
        <View style={styles.topBar}>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={[
              styles.cancelBtn,
              { backgroundColor: colors.surface, borderColor: colors.pixelBorder },
            ]}
          >
            <Text style={[styles.cancelText, { color: colors.textPrimary, fontFamily: fontPixel }]}>
              Cancel
            </Text>
          </Pressable>
        </View>

        <View style={styles.container}>
          <View style={styles.headerBlock}>
            <View
              style={[
                styles.emblem,
                {
                  backgroundColor: mode === 'disable' ? colors.dangerSoft : colors.surfaceLight,
                  borderColor: colors.pixelBorder,
                },
              ]}
            >
              {mode === 'disable' ? (
                <ShieldOff size={26} color={colors.danger} strokeWidth={2.1} />
              ) : (
                <ShieldCheck size={26} color={colors.textOnLight} strokeWidth={2.1} />
              )}
            </View>
            <Text style={[styles.heading, { color: colors.textPrimary, fontFamily: fontPixel }]}>
              {heading}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
          </View>

          <View style={styles.dotsSection}>
            <Animated.View style={[styles.dotsRow, { transform: [{ translateX: shakeAnim }] }]}>
              {Array.from({ length: PIN_LENGTH }).map((_, index) => {
                const filled = index < pin.length;
                return (
                  <View
                    key={index}
                    style={[
                      styles.pixelDot,
                      {
                        borderColor: errorMessage ? colors.danger : colors.pixelBorder,
                        backgroundColor: filled ? colors.accent : colors.surface,
                      },
                    ]}
                  />
                );
              })}
            </Animated.View>
            <View style={styles.errorSlot}>
              {errorMessage ? (
                <Text
                  style={[styles.errorText, { color: colors.surfaceLight, fontFamily: fontPixel }]}
                >
                  {errorMessage}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.keypad}>
            {keypadRows.map((row, rowIndex) => (
              <View key={rowIndex} style={styles.keypadRow}>
                {row.map((digit) => (
                  <Pressable
                    key={digit}
                    onPress={() => handleDigit(digit)}
                    style={({ pressed }) => [
                      styles.keyButton,
                      {
                        backgroundColor: pressed ? colors.primary : colors.surface,
                        borderColor: colors.pixelBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.keyText, { color: colors.textPrimary, fontFamily: fontPixel }]}
                    >
                      {digit}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ))}

            <View style={styles.keypadRow}>
              <View style={styles.keySpacer} />
              <Pressable
                onPress={() => handleDigit('0')}
                style={({ pressed }) => [
                  styles.keyButton,
                  {
                    backgroundColor: pressed ? colors.primary : colors.surface,
                    borderColor: colors.pixelBorder,
                  },
                ]}
              >
                <Text style={[styles.keyText, { color: colors.textPrimary, fontFamily: fontPixel }]}>
                  0
                </Text>
              </Pressable>
              <Pressable
                onPress={handleBackspace}
                style={({ pressed }) => [
                  styles.keyButton,
                  {
                    backgroundColor: pressed ? colors.surfaceElevated : colors.surface,
                    borderColor: colors.pixelBorder,
                  },
                ]}
                accessibilityLabel="Delete digit"
              >
                <Delete
                  size={22}
                  color={pin.length > 0 ? colors.textPrimary : colors.textMuted}
                  strokeWidth={2}
                />
              </Pressable>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    alignItems: 'flex-start',
  },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 3,
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '700',
  },
  container: {
    flex: 1,
    justifyContent: 'space-evenly',
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingBottom: 24,
  },
  headerBlock: {
    alignItems: 'center',
  },
  emblem: {
    width: 60,
    height: 60,
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  heading: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 260,
  },
  dotsSection: {
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 10,
  },
  pixelDot: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 2,
  },
  errorSlot: {
    height: 20,
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '700',
  },
  keypad: {
    width: '100%',
    maxWidth: 276,
    gap: 12,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  keyButton: {
    width: 78,
    height: 64,
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keySpacer: {
    width: 78,
    height: 64,
  },
  keyText: {
    fontSize: 24,
    fontWeight: '700',
  },
});
