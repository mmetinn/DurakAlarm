import { Platform, PermissionsAndroid, Alert, Linking } from 'react-native';
import Geolocation from '@react-native-community/geolocation';

export type LocationPermissionLevel = 'denied' | 'whenInUse' | 'always';

function openAppSettings(): void {
  Linking.openSettings();
}

function showSettingsCTA(message: string): void {
  Alert.alert(
    'Konum İzni Gerekli',
    message,
    [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Ayarlara Git', onPress: openAppSettings },
    ],
  );
}

async function requestIOS(): Promise<LocationPermissionLevel> {
  // @react-native-community/geolocation handles iOS permissions automatically
  // when getCurrentPosition or watchPosition is called.
  // For "Always" permission, user must grant it in Settings.
  return new Promise(resolve => {
    Geolocation.getCurrentPosition(
      () => resolve('whenInUse'),
      () => {
        showSettingsCTA(
          'Alarm çalabilmesi için konum iznine ihtiyaç var. Ayarlardan "Her Zaman İzin Ver" seçeneğini açın.',
        );
        resolve('denied');
      },
      { enableHighAccuracy: false, timeout: 10000 },
    );
  });
}

async function requestAndroid(): Promise<LocationPermissionLevel> {
  // Step 1: foreground
  const fine = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    {
      title: 'Konum İzni',
      message: 'Durağınıza yaklaştığınızda alarm çalabilmesi için konumunuza ihtiyaç var.',
      buttonNeutral: 'Sonra Sor',
      buttonNegative: 'Reddet',
      buttonPositive: 'İzin Ver',
    },
  );

  if (fine !== PermissionsAndroid.RESULTS.GRANTED) {
    if (fine === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      showSettingsCTA('Konum izni engellendi. Ayarlardan "İzinler → Konum" bölümünden etkinleştirin.');
    }
    return 'denied';
  }

  // Step 2: background location
  if (Platform.Version < 29) return 'always';

  const alreadyGranted = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION,
  );
  if (alreadyGranted) return 'always';

  // Android 10-11 (API 29-30): request() açar sistem dialogunu
  // Android 12+ (API 31+): request() direkt ayarlara yönlendirir
  // Her iki durumda da foreground verildikten sonra güvenli
  return new Promise(resolve => {
    Alert.alert(
      'Arka Planda Konum İzni',
      'Telefon cebinizdeyken alarm çalabilmesi için "Her zaman izin ver" seçeneğini seçin.',
      [
        { text: 'Şimdi Değil', style: 'cancel', onPress: () => resolve('whenInUse') },
        {
          text: 'İzin Ver',
          onPress: async () => {
            try {
              const bg = await PermissionsAndroid.request(
                PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION,
                {
                  title: 'Arka Planda Konum',
                  message: '"Her zaman izin ver" seçeneğini seçin.',
                  buttonPositive: 'Devam',
                },
              );
              resolve(bg === PermissionsAndroid.RESULTS.GRANTED ? 'always' : 'whenInUse');
            } catch {
              // Bazı üretici ROM'larında request() çalışmaz, ayarlara yönlendir
              Linking.openSettings();
              resolve('whenInUse');
            }
          },
        },
      ],
    );
  });
}

export async function requestNotificationPermission(): Promise<void> {
  if (Platform.OS !== 'android' || Platform.Version < 33) return;
  try {
    await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
  } catch { /* non-fatal */ }
}

export async function requestLocationPermissions(): Promise<LocationPermissionLevel> {
  if (Platform.OS === 'ios') return requestIOS();
  return requestAndroid();
}

export async function checkLocationPermissionLevel(): Promise<LocationPermissionLevel> {
  if (Platform.OS === 'ios') {
    return 'whenInUse'; // iOS handled natively by the OS
  }

  const fine = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  );
  if (!fine) return 'denied';

  if (Platform.Version < 29) return 'always';

  const bg = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION,
  );
  return bg ? 'always' : 'whenInUse';
}
