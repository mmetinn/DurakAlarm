import React, { useEffect, useRef } from 'react';
import {
  Modal, View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Animated, Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '../constants';

const SHOWN_KEY = '@DurakAlarm:onboardingShown';
const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const STEPS = [
  {
    icon: '🗺️',
    title: 'Haritadan Nokta Seç',
    desc: 'Haritaya dokunarak durağını işaretle ya da adres arama kutusunu kullan.',
  },
  {
    icon: '🏷️',
    title: 'İstediğin İsmi Ver',
    desc: '"Kadıköy İskele", "İş Yeri" gibi anlamlı isimler vererek tekrar kullanabilirsin.',
  },
  {
    icon: '⏰',
    title: 'Alarm Kur',
    desc: 'Mesafe seç ve alarmı başlat. Telefonu cebine at — yaklaşınca alarm çalar.',
  },
  {
    icon: '📍',
    title: '3 Noktaya Kadar',
    desc: 'Aktarmalı yolculuklarda aynı anda 3 farklı noktayı takip edebilirsin.',
  },
];

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function OnboardingModal({ visible, onClose }: Props) {
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 0, useNativeDriver: true, tension: 65, friction: 10,
      }).start();
    }
  }, [visible]);

  const handleClose = () => {
    Animated.timing(slideAnim, {
      toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true,
    }).start(onClose);
  };

  return (
    <Modal transparent visible={visible} animationType="none" statusBarTranslucent>
      <View style={styles.overlay}>
        <Animated.View style={[styles.sheet, { transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.handle} />

          <Text style={styles.title}>DurakAlarm'a Hoş Geldin 👋</Text>
          <Text style={styles.subtitle}>
            Toplu taşımada durağını asla kaçırma.
          </Text>

          <ScrollView contentContainerStyle={styles.steps} showsVerticalScrollIndicator={false}>
            {STEPS.map((step, i) => (
              <View key={i} style={styles.step}>
                <Text style={styles.stepIcon}>{step.icon}</Text>
                <View style={styles.stepText}>
                  <Text style={styles.stepTitle}>{step.title}</Text>
                  <Text style={styles.stepDesc}>{step.desc}</Text>
                </View>
              </View>
            ))}
          </ScrollView>

          <TouchableOpacity style={styles.startBtn} onPress={handleClose}>
            <Text style={styles.startBtnText}>Hadi Başlayalım!</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

export async function shouldShowOnboarding(): Promise<boolean> {
  const shown = await AsyncStorage.getItem(SHOWN_KEY);
  if (!shown) {
    await AsyncStorage.setItem(SHOWN_KEY, '1');
    return true;
  }
  return false;
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.bgCard,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 24, paddingBottom: 40,
    maxHeight: SCREEN_HEIGHT * 0.85,
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center', marginBottom: 20,
  },
  title: {
    color: Colors.text, fontSize: 24, fontWeight: '900', textAlign: 'center',
  },
  subtitle: {
    color: Colors.textSub, fontSize: 14, textAlign: 'center',
    marginTop: 6, marginBottom: 24,
  },
  steps: { gap: 16, paddingBottom: 8 },
  step: {
    flexDirection: 'row', gap: 16, alignItems: 'flex-start',
    backgroundColor: Colors.bgCardLight,
    borderRadius: 16, padding: 14,
    borderWidth: 1, borderColor: Colors.border,
  },
  stepIcon: { fontSize: 32, marginTop: 2 },
  stepText: { flex: 1, gap: 4 },
  stepTitle: { color: Colors.text, fontSize: 15, fontWeight: '800' },
  stepDesc:  { color: Colors.textSub, fontSize: 13, lineHeight: 19 },

  startBtn: {
    marginTop: 20,
    backgroundColor: Colors.primaryDark,
    borderRadius: 18, padding: 16, alignItems: 'center',
  },
  startBtnText: { color: Colors.white, fontSize: 17, fontWeight: '900' },
});
