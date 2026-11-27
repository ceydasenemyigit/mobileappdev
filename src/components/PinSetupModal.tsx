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
  const { colors } = useAppTheme();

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

      // confirmNew
      if (completedPin !== draftNewPin) {
        setErrorMessage('PINs did not match. Please try again.');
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
        ? 'Disable PIN Lock'
        : 'Verify Current PIN'
      : step === 'enterNew'
        ? mode === 'change'
          ? 'Enter New PIN'
          : 'Create a 4-Digit PIN'
        : 'Confirm New PIN';

  const subtitle =
    step === 'verifyCurrent'
      ? mode === 'disable'
        ? 'Enter your current PIN to turn off App Lock'
        : 'Enter your existing 4-digit PIN first'
      : step === 'enterNew'
        ? 'Choose 4 digits to protect your EchoLog archive'
        : 'Re-enter your new 4-digit PIN to confirm';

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
        {/* Top Bar */}
        <View style={styles.topBar}>
          <Pressable onPress={onClose} hitSlop={10}>
            <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Cancel</Text>
          </Pressable>
        </View>

        <View style={styles.container}>
          <View style={styles.headerBlock}>
            <View
              style={[
                styles.emblem,
                {
                  backgroundColor: mode === 'disable' ? colors.dangerSoft : colors.sageSoft,
                  borderColor: colors.border,
                },
              ]}
            >
              {mode === 'disable' ? (
                <ShieldOff size={26} color={colors.danger} strokeWidth={1.9} />
              ) : (
                <ShieldCheck size={26} color={colors.sage} strokeWidth={1.9} />
              )}
            </View>
            <Text style={[styles.heading, { color: colors.textPrimary }]}>{heading}</Text>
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
                      styles.dot,
                      {
                        borderColor: errorMessage
                          ? colors.danger
                          : filled
                            ? colors.sage
                            : colors.border,
                        backgroundColor: filled ? colors.sage : 'transparent',
                      },
                    ]}
                  />
                );
              })}
            </Animated.View>
            <View style={styles.errorSlot}>
              {errorMessage ? (
                <Text style={[styles.errorText, { color: colors.danger }]}>{errorMessage}</Text>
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
                        backgroundColor: pressed ? colors.sageSoft : colors.surface,
                        borderColor: pressed ? colors.sage : colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.keyText, { color: colors.textPrimary }]}>{digit}</Text>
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
                    backgroundColor: pressed ? colors.sageSoft : colors.surface,
                    borderColor: pressed ? colors.sage : colors.border,
                  },
                ]}
              >
                <Text style={[styles.keyText, { color: colors.textPrimary }]}>0</Text>
              </Pressable>
              <Pressable
                onPress={handleBackspace}
                style={({ pressed }) => [
                  styles.keyButton,
                  {
                    backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
                    borderColor: 'transparent',
                  },
                ]}
                accessibilityLabel="Delete digit"
              >
                <Delete
                  size={24}
                  color={pin.length > 0 ? colors.textPrimary : colors.textMuted}
                  strokeWidth={1.8}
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
    paddingHorizontal: 20,
    paddingVertical: 14,
    alignItems: 'flex-start',
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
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
    borderRadius: 30,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 260,
  },
  dotsSection: {
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 18,
    marginBottom: 10,
  },
  dot: {
    width: 15,
    height: 15,
    borderRadius: 8,
    borderWidth: 1.8,
  },
  errorSlot: {
    height: 20,
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 13,
    fontWeight: '500',
  },
  keypad: {
    width: '100%',
    maxWidth: 280,
    gap: 14,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  keyButton: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keySpacer: {
    width: 74,
    height: 74,
  },
  keyText: {
    fontSize: 26,
    fontWeight: '500',
  },
});
