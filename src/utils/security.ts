import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const PIN_KEY = 'dailydiary_pin_code';
const PIN_PROMPT_STATUS_KEY = 'dailydiary_pin_prompt_status';
const BIOMETRICS_ENABLED_KEY = 'dailydiary_biometrics_enabled';

export type PinPromptStatus = 'unset' | 'disabled' | 'enabled';

// In-memory fallback for environments where localStorage & SecureStore are unavailable
const webMemoryStore = new Map<string, string>();

async function isSecureStoreSupported(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
}

async function getSecret(key: string): Promise<string | null> {
  if (await isSecureStoreSupported()) {
    return SecureStore.getItemAsync(key);
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      // Fall back to memory store if storage is restricted
    }
  }
  return webMemoryStore.get(key) ?? null;
}

async function setSecret(key: string, value: string): Promise<void> {
  if (await isSecureStoreSupported()) {
    await SecureStore.setItemAsync(key, value);
    return;
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(key, value);
      return;
    } catch {
      // Fall back to memory store
    }
  }
  webMemoryStore.set(key, value);
}

async function deleteSecret(key: string): Promise<void> {
  if (await isSecureStoreSupported()) {
    await SecureStore.deleteItemAsync(key);
    return;
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(key);
      return;
    } catch {
      // Fall back to memory store
    }
  }
  webMemoryStore.delete(key);
}

export interface LockSecurityConfig {
  hasPin: boolean;
  pinPromptStatus: PinPromptStatus;
  biometricsAvailable: boolean;
  biometricsEnabled: boolean;
  biometricLabel: string;
}

export async function getBiometricAvailability(): Promise<{
  available: boolean;
  label: string;
}> {
  if (Platform.OS === 'web') {
    return { available: false, label: 'Biometrics' };
  }

  try {
    const [hasHardware, isEnrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);

    if (!hasHardware || !isEnrolled) {
      return { available: false, label: 'Biometrics' };
    }

    const hasFace = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
    const hasFinger = types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);

    if (Platform.OS === 'ios' && hasFace) {
      return { available: true, label: 'Face ID' };
    }
    if (Platform.OS === 'ios' && hasFinger) {
      return { available: true, label: 'Touch ID' };
    }
    if (hasFace && !hasFinger) {
      return { available: true, label: 'Face Unlock' };
    }
    return { available: true, label: 'Fingerprint' };
  } catch {
    return { available: false, label: 'Biometrics' };
  }
}

export async function getLockSecurityConfig(): Promise<LockSecurityConfig> {
  const [pin, promptStatusRaw, bioPref, bioInfo] = await Promise.all([
    getSecret(PIN_KEY),
    getSecret(PIN_PROMPT_STATUS_KEY),
    getSecret(BIOMETRICS_ENABLED_KEY),
    getBiometricAvailability(),
  ]);

  const hasPin = Boolean(pin && pin.length === 4);
  const pinPromptStatus: PinPromptStatus = hasPin
    ? 'enabled'
    : promptStatusRaw === 'disabled'
      ? 'disabled'
      : 'unset';

  const biometricsEnabled = bioInfo.available && bioPref !== 'false';

  return {
    hasPin,
    pinPromptStatus,
    biometricsAvailable: bioInfo.available,
    biometricsEnabled,
    biometricLabel: bioInfo.label,
  };
}

export async function savePinCode(pin: string): Promise<void> {
  if (!/^\d{4}$/.test(pin)) {
    throw new Error('PIN must be exactly 4 digits.');
  }
  await setSecret(PIN_KEY, pin);
  await setSecret(PIN_PROMPT_STATUS_KEY, 'enabled');
}

export async function verifyPinCode(candidate: string): Promise<boolean> {
  const stored = await getSecret(PIN_KEY);
  return stored !== null && stored === candidate;
}

export async function removePinCode(): Promise<void> {
  await deleteSecret(PIN_KEY);
  await setSecret(PIN_PROMPT_STATUS_KEY, 'disabled');
}

export async function markPinPromptDisabled(): Promise<void> {
  await setSecret(PIN_PROMPT_STATUS_KEY, 'disabled');
}

export async function setBiometricsPreference(enabled: boolean): Promise<void> {
  await setSecret(BIOMETRICS_ENABLED_KEY, enabled ? 'true' : 'false');
}

export async function promptBiometricAuth(promptMessage = 'Unlock DailyDiary'): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Use PIN',
      disableDeviceFallback: true,
    });
    return result.success;
  } catch {
    return false;
  }
}
