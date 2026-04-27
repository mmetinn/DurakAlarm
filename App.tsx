import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar, Text } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Geolocation from '@react-native-community/geolocation';

import MapScreen      from './src/screens/MapScreen';
import AlarmScreen    from './src/screens/AlarmScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import OnboardingModal, { shouldShowOnboarding } from './src/components/OnboardingModal';
import { Colors }     from './src/constants';
import { useAlarmStore } from './src/store/alarmStore';
import AlarmService   from './src/services/AlarmService';
import { StorageService } from './src/services/StorageService';
import { requestLocationPermissions } from './src/services/PermissionService';
import { navigationRef } from './src/navigation/navigationRef';

const Tab = createBottomTabNavigator();

const DarkTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: Colors.bg,
    card:       Colors.bgCard,
    text:       Colors.text,
    border:     Colors.border,
    primary:    Colors.primary,
  },
};

export default function App() {
  const { alarmStatus, addActiveAlarm, updateLocation } = useAlarmStore();
  const prevStatusRef = useRef(alarmStatus);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    AlarmService.setupChannels().catch(() => {});

    // Onboarding — göster sadece ilk açılışta
    shouldShowOnboarding().then(show => { if (show) setShowOnboarding(true); });

    // Konum iznini hemen iste
    requestLocationPermissions().then(() => {
      // İlk konumu al ve store'a kaydet
      Geolocation.getCurrentPosition(
        pos => updateLocation(
          { latitude: pos.coords.latitude, longitude: pos.coords.longitude },
          pos.coords.accuracy,
        ),
        () => {},
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 30000 },
      );
    }).catch(() => {});

    // Öldürülen uygulamada aktif alarımı geri yükle
    StorageService.restoreAlarmState()
      .then(saved => { if (saved) addActiveAlarm(saved); })
      .catch(() => {});
  }, []);

  // Alarm tetiklenince Alarm sekmesine geç
  useEffect(() => {
    if (prevStatusRef.current !== 'triggered' && alarmStatus === 'triggered') {
      navigationRef.navigate('Alarm');
    }
    prevStatusRef.current = alarmStatus;
  }, [alarmStatus]);

  const isActive    = alarmStatus === 'tracking' || alarmStatus === 'searching';
  const isTriggered = alarmStatus === 'triggered';

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={Colors.bg} />
      <NavigationContainer ref={navigationRef} theme={DarkTheme}>
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarStyle: {
              backgroundColor: Colors.bgCard,
              borderTopColor: Colors.border,
              borderTopWidth: 1,
              display: isTriggered ? 'none' : 'flex',
            },
            tabBarActiveTintColor:   Colors.primary,
            tabBarInactiveTintColor: Colors.textMuted,
          }}
        >
          <Tab.Screen
            name="Harita"
            component={MapScreen}
            options={{
              tabBarLabel: 'Harita',
              tabBarIcon: ({ color }) => (
                <Text style={{ fontSize: 22, color }}>🗺️</Text>
              ),
            }}
          />
          <Tab.Screen
            name="Alarm"
            component={AlarmScreen}
            options={{
              tabBarLabel: 'Alarm',
              tabBarIcon: ({ color }) => (
                <Text style={{ fontSize: 22, color: isTriggered ? Colors.danger : isActive ? Colors.success : color }}>
                  {isTriggered ? '🚨' : isActive ? '🔔' : '🔕'}
                </Text>
              ),
              tabBarBadge: isTriggered ? '!' : isActive ? ' ' : undefined,
              tabBarBadgeStyle: {
                backgroundColor: isTriggered ? Colors.danger : Colors.success,
                minWidth: 10, height: 10, borderRadius: 5,
              },
            }}
          />
          <Tab.Screen
            name="Ayarlar"
            component={SettingsScreen}
            options={{
              tabBarLabel: 'Ayarlar',
              tabBarIcon: ({ color }) => (
                <Text style={{ fontSize: 22, color }}>⚙️</Text>
              ),
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>

      <OnboardingModal
        visible={showOnboarding}
        onClose={() => setShowOnboarding(false)}
      />
    </SafeAreaProvider>
  );
}
