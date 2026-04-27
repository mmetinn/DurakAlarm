# DurakAlarm

Toplu taşıma yolcuları için konum tabanlı durak alarm uygulaması.  
Telefon cebinizdeyken bile yaklaşan durağı kaçırmamanızı sağlar.  
**Türkiye pazarı · iOS + Android · React Native CLI · TypeScript**

---

## Özellikler

### Ücretsiz
| Özellik | Detay |
|---------|-------|
| Tek nokta alarmı | Haritadan bir durak seç, alarm başlat |
| Arka plan takibi | Ekran kapalı ve app arka plandayken çalışır |
| Sessiz mod alarmı | iOS: Critical Alert · Android: STREAM_ALARM |
| Son kullanılanlar | Hızlı seç chip listesi (max 5) |
| Kilit ekranı bildirimi | Full-screen intent ile uyarı |

### Premium (👑)
| Özellik | Detay |
|---------|-------|
| Çoklu nokta (3'e kadar) | Aktarmalı yolculuklar için eş zamanlı takip |
| Hız bazlı erken uyarı | Araç hızına göre otomatik genişleyen alarm mesafesi |
| Favori noktalar | Sınırsız kayıt |

---

## Mimari

```
App.tsx
 ├── NavigationContainer (bottom tabs)
 │    ├── MapScreen          ← durak seç, alarm kur
 │    ├── AlarmScreen        ← tracking durumu + tetiklenen alarm
 │    ├── PremiumScreen      ← paywall, dev toggle
 │    └── SettingsScreen     ← kayıtlı alarmlar, dev panel
 │
 ├── Store (Zustand + AsyncStorage persist)
 │    ├── alarmStore         ← activeAlarms[], distancesToTargets, alarmStatus
 │    └── premiumStore       ← isPremium
 │
 ├── Services
 │    ├── LocationService    ← react-native-background-geolocation wrapper
 │    │                         multi-target, speed-based radius, try-catch
 │    ├── AlarmService       ← react-native-sound + Notifee
 │    ├── PermissionService  ← 2-step iOS/Android location permission flow
 │    ├── StorageService     ← AsyncStorage: recents, favorites, alarm restore
 │    └── BatteryOptimizationService ← Android one-shot brand-specific warning
 │
 ├── Hooks
 │    └── useAlarmTracking   ← wires store ↔ LocationService ↔ AlarmService
 │
 └── Utils
      ├── distance.ts        ← haversineDistance, formatDistance
      ├── speedBasedRadius.ts← effectiveRadius(base, speedMs)
      ├── analytics.ts       ← stub events (swap for Mixpanel/Firebase)
      └── errorMessages.ts   ← Turkish GPS/permission error messages
```

### Arka Plan Çalışma Mekanizması

**Android**
`FOREGROUND_SERVICE` + `foregroundServiceType=location` → kalıcı bildirim.
`stopOnTerminate: false` + `startOnBoot: true` → uygulama öldürülse bile çalışmaya devam eder.
`WAKE_LOCK` → ekranı uyandırır.

**iOS**
`UIBackgroundModes: location, audio, fetch` → arka planda konum güncelleme.
`locationAuthorizationRequest: Always` → significant-location-changes fallback dahil.
`AVAudioSession Playback` kategorisi → sessiz modda ses çalar.
`critical: true` → Do Not Disturb'ü aşar.

---

## Bağımlılıklar

```json
{
  "react-native-background-geolocation": "^4.17.0",
  "@notifee/react-native": "^9.x",
  "react-native-sound": "^0.13.0",
  "react-native-permissions": "^5.x",
  "react-native-maps": "^1.x",
  "zustand": "^5.x",
  "@react-native-async-storage/async-storage": "^3.x"
}
```

### iOS Lisans Notu ⚠️

`react-native-background-geolocation` iOS sürümü **ticari lisans** gerektirir.
Açık kaynak / hobbyist kullanım için `react-native-background-fetch` alternatifi değerlendirilebilir.
Lisans satın alma: https://www.transistorsoft.com/shop/products/react-native-background-geolocation

---

## Kurulum

```bash
npm install

# iOS
cd ios && pod install && cd ..
npx react-native run-ios

# Android
npx react-native run-android
```

### Android `build.gradle` Eklentisi (background-geolocation)
```groovy
// android/build.gradle → allprojects.repositories
maven {
  url "${project(':react-native-background-geolocation').projectDir}/libs"
}
```

---

## Testler

```bash
# Tüm unit testler
npm test

# Belirli dosya
npx jest __tests__/distance.test.ts
npx jest __tests__/speedBasedRadius.test.ts
```

Manuel test senaryoları için bkz. [TEST_PLAN.md](TEST_PLAN.md).

---

## Known Limitations

| Platform | Sınırlama |
|----------|-----------|
| iOS — uygulama killed | Significant-location-changes kullanılır; hassasiyet ~100–200 m düşer |
| iOS — Background location | "Always" izni olmadan arka planda GPS çalışmaz |
| Android — OEM battery kill | Xiaomi/Huawei gibi markalar background process'i öldürebilir; kullanıcıya pil optimizasyon uyarısı gösterilir (tek seferlik) |
| Android API < 29 | `ACCESS_BACKGROUND_LOCATION` yok; foreground izni yeterli |
| Hız bazlı radius | GPS hız bilgisi iç mekanda güvenilmez; yaya moduna düşer |
| Çoklu alarm sesi | Aynı anda birden fazla alarm tetiklenirse sadece ilk durak için ses çalar |

---

## Analytics & Monitoring

`src/utils/analytics.ts` içinde stub event'ler:

| Event | Ne zaman |
|-------|----------|
| `alarm_started` | İlk tracking başlangıcında |
| `alarm_triggered` | Hedefe ulaşıldığında |
| `alarm_cancelled` | Kullanıcı iptal ettiğinde |
| `premium_viewed` | PremiumScreen açıldığında |
| `permission_denied` | İzin reddedildiğinde |

SDK entegrasyonu için `analytics.ts` içindeki TODO comment'lere bakın.

Hata izleme için `LocationService.ts` içindeki Sentry TODO satırları:
```ts
// TODO: Sentry.captureException(err);
```
`@sentry/react-native` kurulup `Sentry.init()` çağrıldıktan sonra bu satırlar aktif edilir.

---

## Store Submission Adımları

### TestFlight (iOS Internal Testing)

```bash
# 1. Bundle ID kaydet: developer.apple.com → Identifiers → com.durakalarm.app
# 2. Distribution provisioning profile oluştur
# 3. Xcode → Version: 1.0.0, Build: 1

# 4. Archive
xcodebuild archive \
  -scheme DurakAlarm \
  -configuration Release \
  -archivePath build/DurakAlarm.xcarchive

# 5. Export IPA
xcodebuild -exportArchive \
  -archivePath build/DurakAlarm.xcarchive \
  -exportPath build/ipa \
  -exportOptionsPlist ExportOptions.plist

# 6. Transporter veya Xcode Organizer ile App Store Connect'e yükle
# 7. App Store Connect → TestFlight → Internal Testing → Build seç → Enable
```

**Kritik App Store Review notları:**
- Location "Always" kullanımı: Privacy description doldurulmuş ✅
- Background audio: `UIBackgroundModes` içinde `audio` mevcut ✅
- Arka plan konum açıklaması: "Kullanıcı belirlediği durağa yaklaştığında sesli uyarı vermek amacıyla arka planda konum kullanılmaktadır."

### Google Play Internal Testing

```bash
# 1. Keystore oluştur (bir kez)
keytool -genkeypair -v \
  -storefile android/app/release.keystore \
  -alias durakalarm \
  -keyalg RSA -keysize 2048 -validity 10000

# 2. android/gradle.properties (git'e ekleme!)
# MYAPP_RELEASE_STORE_FILE=release.keystore
# MYAPP_RELEASE_KEY_ALIAS=durakalarm
# MYAPP_RELEASE_STORE_PASSWORD=...
# MYAPP_RELEASE_KEY_PASSWORD=...

# 3. Release build
cd android && ./gradlew bundleRelease   # AAB (önerilen)

# 4. Google Play Console → Internal Testing → Create release → AAB yükle
# 5. Testers → Internal testers ekle → Track activate
```

**Play Store notları:**
- `ACCESS_BACKGROUND_LOCATION` izin beyanı: "Arka planda konum, belirlenen durağa yaklaşıldığında alarm vermek için kullanılır." ✅
- `FOREGROUND_SERVICE_LOCATION` beyanı (API 34+) ✅

---

## Premium Entegrasyonu (Gelecek)

```bash
npm install react-native-purchases
cd ios && pod install
```

`src/screens/PremiumScreen.tsx` içindeki TODO comment bloğuna ve
`src/store/premiumStore.ts` içindeki `setPremium(bool)` metoduna bakın.
