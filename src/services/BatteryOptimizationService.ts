import { Platform, Alert, NativeModules, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SHOWN_KEY = '@DurakAlarm:batteryOptShown';

// Manufacturers known for aggressive background-process killing.
// Source: https://dontkillmyapp.com
const AGGRESSIVE_BRANDS = ['xiaomi', 'redmi', 'huawei', 'honor', 'oppo', 'vivo', 'oneplus', 'meizu'];

function getManufacturer(): string {
  // react-native exposes Platform.constants on Android
  const constants = (Platform as any).constants ?? {};
  return (constants.Manufacturer ?? constants.Brand ?? '').toLowerCase();
}

function isAggressiveBrand(): boolean {
  const mfr = getManufacturer();
  return AGGRESSIVE_BRANDS.some(b => mfr.includes(b));
}

/** Brand-specific instructions for battery whitelist */
function brandInstructions(manufacturer: string): string {
  if (manufacturer.includes('xiaomi') || manufacturer.includes('redmi')) {
    return (
      'MIUI: Uygulamalar → DurakAlarm → Pil tasarrufu → "Kısıtlama yok" seçin.\n' +
      'Ayrıca "Güvenlik" uygulamasından → Pil → Uygulama pili yönetimi → DurakAlarm → "Arka planda çalış" açık.'
    );
  }
  if (manufacturer.includes('huawei') || manufacturer.includes('honor')) {
    return (
      'EMUI: Ayarlar → Pil → Uygulama başlatma → DurakAlarm → "Manuel yönet" seçin ve tüm seçenekleri açın.'
    );
  }
  if (manufacturer.includes('oppo')) {
    return (
      'ColorOS: Ayarlar → Pil → Güç tasarrufu → DurakAlarm → "Normal" olarak ayarlayın.'
    );
  }
  if (manufacturer.includes('vivo')) {
    return (
      'FuntouchOS: iManager → Uygulama yöneticisi → DurakAlarm → Arka plan güç tüketimi → "Yüksek arka plan güç kullanımına izin ver".'
    );
  }
  // Generic Android
  return 'Ayarlar → Pil → Pil optimizasyonu → DurakAlarm → "Optimize etme" seçin.';
}

/**
 * Call once when the user starts their first alarm.
 * Shows a one-time alert with brand-specific battery whitelist instructions.
 * Does nothing on iOS (not needed) or if already shown.
 */
export async function promptBatteryOptimization(): Promise<void> {
  if (Platform.OS !== 'android') return;

  const alreadyShown = await AsyncStorage.getItem(SHOWN_KEY);
  if (alreadyShown) return;

  await AsyncStorage.setItem(SHOWN_KEY, '1');

  const manufacturer = getManufacturer();
  const aggressive   = isAggressiveBrand();

  const title   = aggressive
    ? `⚠️ ${manufacturer.charAt(0).toUpperCase() + manufacturer.slice(1)} Pil Ayarı Gerekli`
    : '⚡ Pil Optimizasyonu';

  const message =
    'DurakAlarm arka planda çalışabilmek için pil optimizasyonundan muaf tutulmalıdır.\n\n' +
    brandInstructions(manufacturer);

  Alert.alert(
    title,
    message,
    [
      { text: 'Şimdi Değil', style: 'cancel' },
      {
        text: 'Ayarlara Git',
        onPress: () => {
          // ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS is the standard Android intent
          Linking.openSettings();
        },
      },
    ],
    { cancelable: true },
  );
}

/** Reset — only needed for testing */
export async function resetBatteryOptPrompt(): Promise<void> {
  await AsyncStorage.removeItem(SHOWN_KEY);
}
