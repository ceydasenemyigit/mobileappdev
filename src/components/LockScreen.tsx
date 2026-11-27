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
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Delete, Fingerprint, Lock, ScanFace, ShieldCheck } from 'lucide-react-native';

import { useAppTheme } from '@/theme';
import {
  getLockSecurityConfig,
  markPinSetupSkipped,
  promptBiometricAuth,
  removePinCode,
  savePinCode,
  setBiometricsPreference,
  verifyPinCode,
} from '@/utils/security';

const PIN_LENGTH = 4;

type LockMode = 'none' | 'setup' | 'unlock';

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

interface LockScreenProps {
  mode: 'setup' | 'unlock';
  biometricsAvailable: boolean;
  biometricsEnabled: boolean;
  biometricLabel: string;
  onUnlock: () => void;
  onSetupComplete: (pin: string) => Promise<void>;
  onSkipSetup: () => Promise<void>;
}

export function LockScreen({
  mode,
  biometricsAvailable,
  biometricsEnabled,
  biometricLabel,
  onUnlock,
  onSetupComplete,
  onSkipSetup,
}: LockScreenProps) {
  const { colors } = useAppTheme();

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
    const success = await promptBiometricAuth('Unlock your EchoLog journal');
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
          setErrorMessage('Incorrect PIN. Please try again.');
          triggerShake();
          setTimeout(() => setPin(''), 180);
        }
        return;
      }

      // Setup flow
      if (setupStep === 'create') {
        setFirstPin(completedPin);
        setSetupStep('confirm');
        setPin('');
        setErrorMessage(null);
      } else {
        if (completedPin !== firstPin) {
          setErrorMessage('PINs did not match. Try again.');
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
      ? 'Welcome Back'
      : setupStep === 'create'
        ? 'Protect Your Journal'
        : 'Confirm Your PIN';

  const subtitle =
    mode === 'unlock'
      ? 'Enter your 4-digit PIN to open EchoLog'
      : setupStep === 'create'
        ? 'Set a 4-digit PIN to keep your daily entries private'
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
              styles.emblemCircle,
              { backgroundColor: colors.sageSoft, borderColor: colors.border },
            ]}
          >
            {mode === 'unlock' ? (
              <Lock size={26} color={colors.sage} strokeWidth={1.8} />
            ) : (
              <ShieldCheck size={28} color={colors.sage} strokeWidth={1.8} />
            )}
          </View>

          <Text style={[styles.brandKicker, { color: colors.terracotta }]}>ECHOLOG</Text>
          <Text style={[styles.heading, { color: colors.textPrimary }]}>{heading}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
        </View>

        {/* PIN Dots */}
        <View style={styles.dotsSection}>
          <Animated.View
            style={[styles.dotsRow, { transform: [{ translateX: shakeAnim }] }]}
          >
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

        {/* Tactile Numeric Keypad */}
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
                      backgroundColor: pressed ? colors.sageSoft : colors.surface,
                      borderColor: pressed ? colors.sage : colors.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Digit ${digit}`}
                >
                  <Text style={[styles.keyText, { color: colors.textPrimary }]}>{digit}</Text>
                </Pressable>
              ))}
            </View>
          ))}

          {/* Bottom Row: Biometric / 0 / Backspace */}
          <View style={styles.keypadRow}>
            {showBiometricKey ? (
              <Pressable
                onPress={handleBiometricPress}
                style={({ pressed }) => [
                  styles.keyButton,
                  {
                    backgroundColor: pressed ? colors.sageSoft : 'transparent',
                    borderColor: 'transparent',
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Unlock with ${biometricLabel}`}
              >
                <BiometricIcon size={26} color={colors.sage} strokeWidth={1.8} />
              </Pressable>
            ) : (
              <View style={styles.keySpacer} />
            )}

            <Pressable
              onPress={() => handleDigitPress('0')}
              style={({ pressed }) => [
                styles.keyButton,
                {
                  backgroundColor: pressed ? colors.sageSoft : colors.surface,
                  borderColor: pressed ? colors.sage : colors.border,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Digit 0"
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
              accessibilityRole="button"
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

        {/* Footer Action */}
        <View style={styles.footerSlot}>
          {mode === 'setup' ? (
            <Pressable
              onPress={onSkipSetup}
              hitSlop={12}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
            >
              <Text style={[styles.skipText, { color: colors.textSecondary }]}>Skip for now</Text>
            </Pressable>
          ) : showBiometricKey ? (
            <Pressable
              onPress={handleBiometricPress}
              hitSlop={12}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
            >
              <Text style={[styles.skipText, { color: colors.sage }]}>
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
      } else if (!config.setupSkipped) {
        setLockMode('setup');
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
    // Safety reset in case the external sheet never backgrounds the app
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

  const handleSkipSetup = useCallback(async () => {
    await markPinSetupSkipped();
    setLockMode('none');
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
        {lockMode !== 'none' ? (
          <View style={StyleSheet.absoluteFill}>
            <LockScreen
              mode={lockMode}
              biometricsAvailable={biometricsAvailable}
              biometricsEnabled={biometricsEnabled}
              biometricLabel={biometricLabel}
              onUnlock={handleUnlock}
              onSetupComplete={handleSetupComplete}
              onSkipSetup={handleSkipSetup}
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
    marginTop: 16,
  },
  emblemCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  brandKicker: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2.2,
    marginBottom: 8,
  },
  heading: {
    fontSize: 24,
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
    marginBottom: 12,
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
  footerSlot: {
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  skipText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
