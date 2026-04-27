# DurakAlarm — Manual Test Plan

Automated unit tests cover pure utilities (`distance.ts`, `speedBasedRadius.ts`).  
The scenarios below require physical devices or simulators with GPS mocking.

---

## 1. Pre-conditions

| Item | Requirement |
|------|-------------|
| iOS device | iPhone running iOS 16+ with "Always" location permission granted |
| Android device | Android 10+ (API 29) with background location granted |
| Test target | Pick a stop ~1 km away; set alarm radius to 200 m |
| Dev mode | `__DEV__ = true` so `LocationService.simulateLocation()` is available |

---

## 2. Core Tracking Scenarios

### T-01 — App foregrounded, screen on → alarm fires
1. Open app, set alarm for a stop 300 m away.
2. Walk/drive toward the stop.
3. **Expected:** Alarm sound plays, vibration starts, AlarmScreen slides in automatically.

### T-02 — App backgrounded (Home button) → alarm fires
1. Set alarm, press Home button.
2. Approach the stop.
3. **Expected:** Full-screen notification appears on top of whatever is open; sound plays; tapping opens AlarmScreen.

### T-03 — App killed (swipe-to-close) → Android fires, iOS approximates
**Android:**
1. Set alarm, swipe-kill the app.
2. Approach the stop.
3. **Expected:** Foreground service keeps running (`stopOnTerminate: false`); notification fires; reopening the app restores the active alarm state.

**iOS:**
1. Same steps.
2. **Expected (iOS limitation):** Significant-location-changes fallback keeps the plugin alive; alarm fires within ~100–200 m accuracy (not exactly at `radiusMeters`). Note in UI: "Uygulama kapatıldıysa konum hassasiyeti azalabilir."

### T-04 — Screen locked + silent mode → alarm overrides silence
1. Set alarm, lock the screen, enable silent/ring-off switch (iOS) or vibration mode (Android).
2. Approach the stop.
3. **Expected:**
   - **iOS:** Critical alert plays at full volume (audio session `Playback` category + `critical: true`).
   - **Android:** `STREAM_ALARM` ensures sound plays through vibration mode; `WAKE_LOCK` wakes the screen; full-screen intent shows over the lock screen.

### T-05 — Battery saver mode active → tracking continues
1. Enable Battery Saver (Android) or Low Power Mode (iOS).
2. Set alarm and background the app.
3. **Expected:** Foreground service (Android) / background location entitlement (iOS) prevents suspension; alarm fires, possibly with slight delay (~30–60 s).

### T-06 — GPS disabled mid-tracking → user notified
1. Start alarm, then disable location services.
2. **Expected:** `onProviderChange` fires → store receives error message → MapScreen/AlarmScreen shows "GPS kapatıldı" banner. Re-enabling GPS resumes tracking without restarting the alarm.

---

## 3. Multi-Alarm (Premium)

### T-07 — Two simultaneous targets, first reached fires
1. Enable Premium (dev toggle).
2. Set two alarms: Stop A (100 m away) and Stop B (500 m away).
3. Move toward Stop A.
4. **Expected:** Stop A alarm fires with correct stop name. Stop B tracking continues silently.

### T-08 — Reaching Stop B after Stop A alarm dismissed
1. After T-07, tap "DURDUR".
2. Move toward Stop B.
3. **Expected:** Stop B does NOT fire — both alarms were part of the same session and clearing the session clears all targets. (Correct UX: start a new alarm for Stop B separately.)

### T-09 — Free user tries to add second alarm → paywall
1. Without Premium, set one alarm.
2. Tap the map to add a second stop.
3. **Expected:** Alert shown: "Ücretsiz planda en fazla 1 nokta" with "Premium'a Bak" button.

---

## 4. Speed-Based Radius

### T-10 — Metro speed expands radius by 500 m
1. In simulator / mock location, set speed to 14 m/s (~50 km/h).
2. Set base radius 200 m; approach a stop from 700 m.
3. **Expected:** Alarm fires at ~700 m (200 + 500 m expansion).

### T-11 — Walking speed uses exact radius
1. Set speed to 1.5 m/s (~5 km/h).
2. Same 200 m base radius.
3. **Expected:** Alarm fires only at ≤ 200 m.

---

## 5. Permissions & Error Handling

### T-12 — Location permission denied → graceful message
1. Revoke location permission in OS settings.
2. Tap "Alarmı Başlat".
3. **Expected:** Turkish error message shown, `alarmStatus` stays `idle`, no crash.

### T-13 — Background location WhenInUse only (iOS) → rationale shown
1. Grant "While Using App" but deny "Always".
2. Start alarm and background the app.
3. **Expected:** `PERMISSION_WHEN_IN_USE_ONLY` message shown; tracking starts but with a warning that alarm may not fire while app is closed.

### T-14 — Battery optimisation prompt (Android, one-shot)
1. Fresh install. Start first alarm.
2. **Expected:** Battery optimisation alert shown with brand-specific instructions.
3. Start a second alarm.
4. **Expected:** Alert NOT shown again.

---

## 6. State Persistence

### T-15 — App restore after kill with active alarm
1. Start alarm for a stop 500 m away.
2. Force-kill the app from the recent apps list.
3. Reopen the app.
4. **Expected:** MapScreen shows active status bar for the same stop; tracking resumes (BackgroundGeolocation was still running).

### T-16 — Recent locations chip list persists across restarts
1. Set alarms for three different stops across two sessions.
2. Kill and reopen the app.
3. **Expected:** "Son Kullanılanlar" chips show last 5 unique stops.

---

## 7. Dev Simulation (No GPS Required)

```ts
// Paste in a screen component or a dev menu button:
import LocationService from './src/services/LocationService';
import { useAlarmStore } from './src/store/alarmStore';

// After setting an alarm with stop at { lat: 41.0082, lng: 28.9784 }:
LocationService.simulateLocation({ latitude: 41.0082, longitude: 28.9784 }, 0);
// → Should trigger the alarm immediately.

// Simulate metro speed approach:
LocationService.simulateLocation({ latitude: 41.0082, longitude: 28.9784 }, 14);
// → Effective radius = baseRadius + 500 m; fires earlier.
```

---

## 8. Store Submission Smoke Test

Before submitting to TestFlight / Google Play Internal Testing:

- [ ] Run `npm run lint` → 0 errors
- [ ] Run `npm test` → all unit tests pass
- [ ] Build release iOS: `cd ios && xcodebuild -scheme DurakAlarm -configuration Release`
- [ ] Build release Android: `cd android && ./gradlew assembleRelease`
- [ ] T-01 through T-06 pass on physical devices
- [ ] `Info.plist`: `NSLocationAlwaysAndWhenInUseUsageDescription` present
- [ ] `AndroidManifest.xml`: `ACCESS_BACKGROUND_LOCATION` + `FOREGROUND_SERVICE_LOCATION` present
- [ ] No `console.error` in release build
- [ ] Notification channels created on first launch (verify via Android notification settings)
