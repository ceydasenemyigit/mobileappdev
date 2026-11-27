import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const PIN_KEY = 'echolog_pin_code';
const SETUP_SKIPPED_KEY = 'echolog_lock_setup_skipped';
const BIOMETRICS_ENABLED_KEY = 'echolog_biometrics_enabled';

// In-memory fallback for web previews where expo-secure-store is unavailable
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
  return webMemoryStore.get(key) ?? null;
}

async function setSecret(key: string, value: string): Promise<void> {
  if (await isSecureStoreSupported()) {
    await SecureStore.setItemAsync(key, value);
    return;
  }
  webMemoryStore.set(key, value);
}

async function deleteSecret(key: string): Promise<void> {
  if (await isSecureStoreSupported()) {
    await SecureStore.deleteItemAsync(key);
    return;
  }
  webMemoryStore.delete(key);
}

export interface LockSecurityConfig {
  hasPin: boolean;
  setupSkipped: boolean;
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
  const [pin, skipped, bioPref, bioInfo] = await Promise.all([
    getSecret(PIN_KEY),
    getSecret(SETUP_SKIPPED_KEY),
    getSecret(BIOMETRICS_ENABLED_KEY),
    getBiometricAvailability(),
  ]);

  const hasPin = Boolean(pin && pin.length === 4);
  const biometricsEnabled = bioInfo.available && bioPref !== 'false';

  return {
    hasPin,
    setupSkipped: skipped === 'true',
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
  await setSecret(SETUP_SKIPPED_KEY, 'false');
}

export async function verifyPinCode(candidate: string): Promise<boolean> {
  const stored = await getSecret(PIN_KEY);
  return stored !== null && stored === candidate;
}

export async function removePinCode(): Promise<void> {
  await deleteSecret(PIN_KEY);
  await setSecret(SETUP_SKIPPED_KEY, 'true');
}

export async function markPinSetupSkipped(): Promise<void> {
  await setSecret(SETUP_SKIPPED_KEY, 'true');
}

export async function setBiometricsPreference(enabled: boolean): Promise<void> {
  await setSecret(BIOMETRICS_ENABLED_KEY, enabled ? 'true' : 'false');
}

export async function promptBiometricAuth(promptMessage = 'Unlock EchoLog'): Promise<boolean> {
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
