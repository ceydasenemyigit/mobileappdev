import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  AppState,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Delete, Fingerprint, Lock, ScanFace, ShieldCheck } from 'lucide-react-native';

import { PixelCompanion, PixelForestSilhouette } from '@/components/PixelArt';
import { useCompanion } from '@/context/CompanionContext';
import { useAppTheme } from '@/theme';
import {
  getLockSecurityConfig,
  markPinPromptDisabled,
  promptBiometricAuth,
  removePinCode,
  savePinCode,
  setBiometricsPreference,
  verifyPinCode,
} from '@/utils/security';

const PIN_LENGTH = 4;

type LockMode = 'none' | 'prompt' | 'setup' | 'unlock';

interface AppLockContextValue {
  hasPin: boolean;
  biometricsAvailable: boolean;
  biometricsEnabled: boolean;
  biometricLabel: string;
  lockNow: () => void;
  /** Call immediately before opening a native picker (e.g. photo library) to avoid locking on return. */
  suppressNextLock: () => void;
  setNewPin: (pin: string) => Promise<void>;
  disablePin: () => Promise<void>;
  toggleBiometrics: (enabled: boolean) => Promise<void>;
  refreshConfig: () => Promise<void>;
}

const AppLockContext = createContext<AppLockContextValue | null>(null);

export function useAppLock(): AppLockContextValue {
  const ctx = useContext(AppLockContext);
  if (!ctx) {
    throw new Error('useAppLock must be used inside AppLockProvider');
  }
  return ctx;
}

interface PinPromptModalProps {
  visible: boolean;
  onYesSetPin: () => void;
  onRemindLater: () => void;
  onNoThanks: () => Promise<void>;
}

function PinPromptModal({
  visible,
  onYesSetPin,
  onRemindLater,
  onNoThanks,
}: PinPromptModalProps) {
  const { colors, fontPixel } = useAppTheme();
  const { avatar } = useCompanion();

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onRemindLater}>
      <SafeAreaView
        style={[styles.promptScreen, { backgroundColor: colors.background }]}
        edges={['top', 'bottom']}
      >
        <View style={styles.promptInner}>
          {/* Top Pixel Banner */}
          <View
            style={[
              styles.pixelBannerTag,
              { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
            ]}
          >
            <Text style={[styles.brandKicker, { color: colors.textOnLight, fontFamily: fontPixel }]}>
              DAILYDIARY · FOREST JOURNAL
            </Text>
          </View>

          {/* Centered Pixel Cat + Dialog Card */}
          <View style={styles.promptCenterBlock}>
            <View style={styles.catPerchWrap}>
              <PixelCompanion avatar={avatar} variant="sitting" size={76} />
            </View>

            <View
              style={[
                styles.promptDialogCard,
                { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
              ]}
            >
              <Text
                style={[styles.promptTitle, { color: colors.textOnLight, fontFamily: fontPixel }]}
              >
                Would you like to set a 4-digit PIN to lock your diary?
              </Text>
              <Text style={[styles.promptBody, { color: colors.textMutedOnLight }]}>
                Guard your daily forest notes, habits, and reading log with a passcode or
                biometrics. You can change this anytime in Insights.
              </Text>
            </View>

            <View style={styles.horizonWrap}>
              <PixelForestSilhouette width={290} height={44} />
            </View>
          </View>

          {/* Retro Pixel Action Buttons */}
          <View style={styles.promptActions}>
            <Pressable
              onPress={onYesSetPin}
              style={({ pressed }) => [
                styles.pixelPrimaryBtn,
                {
                  backgroundColor: colors.primary,
                  borderColor: colors.pixelBorder,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <Text style={[styles.pixelBtnText, { color: colors.primaryText, fontFamily: fontPixel }]}>
                Yes, Set PIN
              </Text>
            </Pressable>

            <Pressable
              onPress={onRemindLater}
              style={({ pressed }) => [
                styles.pixelSecondaryBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.pixelBorder,
                  opacity: pressed ? 0.86 : 1,
                },
              ]}
            >
              <Text style={[styles.pixelBtnText, { color: colors.textPrimary, fontFamily: fontPixel }]}>
                Remind Me Later
              </Text>
            </Pressable>

            <Pressable
              onPress={onNoThanks}
              hitSlop={10}
              style={({ pressed }) => [styles.promptTertiaryBtn, { opacity: pressed ? 0.65 : 1 }]}
            >
              <Text
                style={[
                  styles.promptTertiaryBtnText,
                  { color: colors.textOnBackground, fontFamily: fontPixel },
                ]}
              >
                No, Thanks
              </Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

interface LockScreenProps {
  mode: 'setup' | 'unlock';
  biometricsAvailable: boolean;
  biometricsEnabled: boolean;
  biometricLabel: string;
  onUnlock: () => void;
  onSetupComplete: (pin: string) => Promise<void>;
  onCancelSetup: () => void;
}

export function LockScreen({
  mode,
  biometricsAvailable,
  biometricsEnabled,
  biometricLabel,
  onUnlock,
  onSetupComplete,
  onCancelSetup,
}: LockScreenProps) {
  const { colors, fontPixel } = useAppTheme();

  const [pin, setPin] = useState('');
  const [setupStep, setSetupStep] = useState<'create' | 'confirm'>('create');
  const [firstPin, setFirstPin] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const hasAutoPromptedRef = useRef(false);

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

  const handleBiometricPress = useCallback(async () => {
    if (mode !== 'unlock' || !biometricsAvailable || !biometricsEnabled || isBusy) {
      return;
    }
    setIsBusy(true);
    setErrorMessage(null);
    const success = await promptBiometricAuth('Unlock your DailyDiary journal');
    setIsBusy(false);
    if (success) {
      onUnlock();
    }
  }, [biometricsAvailable, biometricsEnabled, isBusy, mode, onUnlock]);

  useEffect(() => {
    if (
      mode === 'unlock' &&
      biometricsAvailable &&
      biometricsEnabled &&
      !hasAutoPromptedRef.current
    ) {
      hasAutoPromptedRef.current = true;
      const timer = setTimeout(() => {
        handleBiometricPress();
      }, 280);
      return () => clearTimeout(timer);
    }
  }, [biometricsAvailable, biometricsEnabled, handleBiometricPress, mode]);

  const handleCompletePin = useCallback(
    async (completedPin: string) => {
      if (mode === 'unlock') {
        setIsBusy(true);
        const ok = await verifyPinCode(completedPin);
        setIsBusy(false);
        if (ok) {
          setPin('');
          setErrorMessage(null);
          onUnlock();
        } else {
          setErrorMessage('Incorrect PIN. Try again.');
          triggerShake();
          setTimeout(() => setPin(''), 180);
        }
        return;
      }

      if (setupStep === 'create') {
        setFirstPin(completedPin);
        setSetupStep('confirm');
        setPin('');
        setErrorMessage(null);
      } else {
        if (completedPin !== firstPin) {
          setErrorMessage('PINs did not match.');
          triggerShake();
          setTimeout(() => {
            setPin('');
            setFirstPin('');
            setSetupStep('create');
          }, 220);
          return;
        }
        setIsBusy(true);
        try {
          await onSetupComplete(completedPin);
        } finally {
          setIsBusy(false);
        }
      }
    },
    [firstPin, mode, onSetupComplete, onUnlock, setupStep, triggerShake]
  );

  const handleDigitPress = (digit: string) => {
    if (isBusy || pin.length >= PIN_LENGTH) {
      return;
    }
    setErrorMessage(null);
    const nextPin = pin + digit;
    setPin(nextPin);
    if (nextPin.length === PIN_LENGTH) {
      setTimeout(() => {
        handleCompletePin(nextPin);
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

  const showBiometricKey = mode === 'unlock' && biometricsAvailable && biometricsEnabled;
  const BiometricIcon = biometricLabel.toLowerCase().includes('face') ? ScanFace : Fingerprint;

  const heading =
    mode === 'unlock'
      ? 'WELCOME BACK'
      : setupStep === 'create'
        ? 'SET YOUR PIN'
        : 'CONFIRM PIN';

  const subtitle =
    mode === 'unlock'
      ? 'Enter 4-digit PIN to open DailyDiary'
      : setupStep === 'create'
        ? 'Choose 4 digits to lock your forest diary'
        : 'Re-enter your 4-digit PIN to confirm';

  const keypadRows = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
  ];

  return (
    <SafeAreaView
      style={[styles.overlay, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.container}>
        {/* Header Emblem */}
        <View style={styles.headerBlock}>
          <View
            style={[
              styles.emblemBox,
              { backgroundColor: colors.surfaceLight, borderColor: colors.pixelBorder },
            ]}
          >
            {mode === 'unlock' ? (
              <Lock size={24} color={colors.textOnLight} strokeWidth={2.2} />
            ) : (
              <ShieldCheck size={26} color={colors.textOnLight} strokeWidth={2.2} />
            )}
          </View>

          <Text style={[styles.heading, { color: colors.textOnBackground, fontFamily: fontPixel }]}>
            {heading}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMutedOnBackground }]}>{subtitle}</Text>
        </View>

        {/* Pixel Square PIN Indicators */}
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
                style={[
                  styles.errorText,
                  { color: colors.textOnBackground, fontFamily: fontPixel },
                ]}
              >
                {errorMessage}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Tactile Pixel Keypad */}
        <View style={styles.keypad}>
          {keypadRows.map((row, rowIndex) => (
            <View key={rowIndex} style={styles.keypadRow}>
              {row.map((digit) => (
                <Pressable
                  key={digit}
                  onPress={() => handleDigitPress(digit)}
                  style={({ pressed }) => [
                    styles.keyButton,
                    {
                      backgroundColor: pressed ? colors.primary : colors.surface,
                      borderColor: colors.pixelBorder,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Digit ${digit}`}
                >
                  <Text style={[styles.keyText, { color: colors.textPrimary, fontFamily: fontPixel }]}>
                    {digit}
                  </Text>
                </Pressable>
              ))}
            </View>
          ))}

          {/* Bottom Row */}
          <View style={styles.keypadRow}>
            {showBiometricKey ? (
              <Pressable
                onPress={handleBiometricPress}
                style={({ pressed }) => [
                  styles.keyButton,
                  {
                    backgroundColor: pressed ? colors.primary : colors.surfaceElevated,
                    borderColor: colors.pixelBorder,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Unlock with ${biometricLabel}`}
              >
                <BiometricIcon size={24} color={colors.accent} strokeWidth={2} />
              </Pressable>
            ) : (
              <View style={styles.keySpacer} />
            )}

            <Pressable
              onPress={() => handleDigitPress('0')}
              style={({ pressed }) => [
                styles.keyButton,
                {
                  backgroundColor: pressed ? colors.primary : colors.surface,
                  borderColor: colors.pixelBorder,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Digit 0"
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
              accessibilityRole="button"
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

        {/* Footer Action */}
        <View style={styles.footerSlot}>
          {mode === 'setup' ? (
            <Pressable
              onPress={onCancelSetup}
              hitSlop={12}
              style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
            >
              <Text
                style={[styles.skipText, { color: colors.textOnBackground, fontFamily: fontPixel }]}
              >
                Cancel
              </Text>
            </Pressable>
          ) : showBiometricKey ? (
            <Pressable
              onPress={handleBiometricPress}
              hitSlop={12}
              style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
            >
              <Text
                style={[styles.skipText, { color: colors.textOnBackground, fontFamily: fontPixel }]}
              >
                Use {biometricLabel}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

export function AppLockProvider({ children }: { children: React.ReactNode }) {
  const { colors } = useAppTheme();

  const [ready, setReady] = useState(false);
  const [lockMode, setLockMode] = useState<LockMode>('none');
  const [hasPin, setHasPin] = useState(false);
  const [biometricsAvailable, setBiometricsAvailable] = useState(false);
  const [biometricsEnabled, setBiometricsEnabled] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState('Biometrics');

  const appStateRef = useRef<string>(AppState.currentState ?? 'active');
  const suppressNextLockRef = useRef(false);
  const hasPinRef = useRef(false);

  const loadConfig = useCallback(async (applyInitialLock: boolean) => {
    const config = await getLockSecurityConfig();
    setHasPin(config.hasPin);
    hasPinRef.current = config.hasPin;
    setBiometricsAvailable(config.biometricsAvailable);
    setBiometricsEnabled(config.biometricsEnabled);
    setBiometricLabel(config.biometricLabel);

    if (applyInitialLock) {
      if (config.hasPin) {
        setLockMode('unlock');
      } else if (config.pinPromptStatus !== 'disabled') {
        setLockMode('prompt');
      } else {
        setLockMode('none');
      }
    }
    setReady(true);
  }, []);

  useEffect(() => {
    loadConfig(true);
  }, [loadConfig]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;

      if (prevState === 'background' && nextState === 'active') {
        if (suppressNextLockRef.current) {
          suppressNextLockRef.current = false;
          return;
        }
        if (hasPinRef.current) {
          setLockMode('unlock');
        }
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  const suppressNextLock = useCallback(() => {
    suppressNextLockRef.current = true;
    setTimeout(() => {
      suppressNextLockRef.current = false;
    }, 30000);
  }, []);

  const lockNow = useCallback(() => {
    if (hasPinRef.current) {
      setLockMode('unlock');
    }
  }, []);

  const setNewPin = useCallback(async (pin: string) => {
    await savePinCode(pin);
    setHasPin(true);
    hasPinRef.current = true;
  }, []);

  const disablePin = useCallback(async () => {
    await removePinCode();
    setHasPin(false);
    hasPinRef.current = false;
    setLockMode('none');
  }, []);

  const toggleBiometrics = useCallback(async (enabled: boolean) => {
    await setBiometricsPreference(enabled);
    setBiometricsEnabled(enabled);
  }, []);

  const refreshConfig = useCallback(async () => {
    await loadConfig(false);
  }, [loadConfig]);

  const handleSetupComplete = useCallback(async (pin: string) => {
    await savePinCode(pin);
    setHasPin(true);
    hasPinRef.current = true;
    setLockMode('none');
  }, []);

  const handlePromptYes = useCallback(() => {
    setLockMode('setup');
  }, []);

  const handlePromptRemindLater = useCallback(() => {
    setLockMode('none');
  }, []);

  const handlePromptNoThanks = useCallback(async () => {
    await markPinPromptDisabled();
    setLockMode('none');
  }, []);

  const handleCancelSetup = useCallback(() => {
    setLockMode('prompt');
  }, []);

  const handleUnlock = useCallback(() => {
    setLockMode('none');
  }, []);

  if (!ready) {
    return <View style={[styles.bootPlaceholder, { backgroundColor: colors.background }]} />;
  }

  return (
    <AppLockContext.Provider
      value={{
        hasPin,
        biometricsAvailable,
        biometricsEnabled,
        biometricLabel,
        lockNow,
        suppressNextLock,
        setNewPin,
        disablePin,
        toggleBiometrics,
        refreshConfig,
      }}
    >
      <View style={styles.rootWrapper}>
        {children}

        <PinPromptModal
          visible={lockMode === 'prompt'}
          onYesSetPin={handlePromptYes}
          onRemindLater={handlePromptRemindLater}
          onNoThanks={handlePromptNoThanks}
        />

        {lockMode === 'setup' || lockMode === 'unlock' ? (
          <View style={StyleSheet.absoluteFill}>
            <LockScreen
              mode={lockMode}
              biometricsAvailable={biometricsAvailable}
              biometricsEnabled={biometricsEnabled}
              biometricLabel={biometricLabel}
              onUnlock={handleUnlock}
              onSetupComplete={handleSetupComplete}
              onCancelSetup={handleCancelSetup}
            />
          </View>
        ) : null}
      </View>
    </AppLockContext.Provider>
  );
}

const styles = StyleSheet.create({
  rootWrapper: {
    flex: 1,
  },
  bootPlaceholder: {
    flex: 1,
  },
  promptScreen: {
    flex: 1,
  },
  promptInner: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 24,
  },
  pixelBannerTag: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRadius: 6,
  },
  brandKicker: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  promptCenterBlock: {
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
  },
  catPerchWrap: {
    marginBottom: -4,
    zIndex: 2,
  },
  promptDialogCard: {
    width: '100%',
    borderWidth: 3,
    borderBottomWidth: 5,
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 22,
    alignItems: 'center',
  },
  promptTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 10,
  },
  promptBody: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  horizonWrap: {
    marginTop: 16,
    opacity: 0.9,
  },
  promptActions: {
    width: '100%',
    maxWidth: 340,
    gap: 10,
  },
  pixelPrimaryBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
  },
  pixelSecondaryBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 6,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
  },
  pixelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  promptTertiaryBtn: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  promptTertiaryBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  overlay: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingVertical: 28,
  },
  headerBlock: {
    alignItems: 'center',
    marginTop: 10,
  },
  emblemBox: {
    width: 60,
    height: 60,
    borderRadius: 8,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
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
    marginBottom: 12,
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
  footerSlot: {
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  skipText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
