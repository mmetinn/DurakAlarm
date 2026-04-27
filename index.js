/**
 * @format
 */

import { AppRegistry } from 'react-native';
import notifee from '@notifee/react-native';
import App from './App';
import { name as appName } from './app.json';
import AlarmService from './src/services/AlarmService';

// Required by Notifee before any asForegroundService notification is displayed.
// This keeps the foreground service alive while tracking is active.
notifee.registerForegroundService(() => {
  return new Promise(() => {
    // Promise intentionally never resolves — service stays alive until
    // stopForegroundService() is called from AlarmService.
  });
});

// Handles notification action buttons (e.g. "Durdur") when app is in background.
try { AlarmService.registerBackgroundHandler(); } catch {}

AppRegistry.registerComponent(appName, () => App);
