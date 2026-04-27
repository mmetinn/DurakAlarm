import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  FlatList, ScrollView, KeyboardAvoidingView, Platform,
  Alert, ActivityIndicator, Modal,
} from 'react-native';
import MapView, { Marker, Circle, PROVIDER_GOOGLE } from 'react-native-maps';
import { useAlarmStore } from '../store/alarmStore';
import { Colors, DEFAULT_RADIUS_METERS, RADIUS_OPTIONS, ALARM_COLORS, MAX_ACTIVE_ALARMS } from '../constants';
import { haversineDistance, formatDistance } from '../utils/distance';
import { speedLabel } from '../utils/speedBasedRadius';
import type { Coordinates, Stop, SavedLocation } from '../types';
import AlarmService from '../services/AlarmService';
import { StorageService } from '../services/StorageService';
import { searchAddress, reverseGeocode, type GeocodingResult } from '../services/GeocodingService';
import { useAlarmTracking } from '../hooks/useAlarmTracking';

let stopIdCounter = 0;

export default function MapScreen() {
  const mapRef = useRef<MapView>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    location, alarms, activeAlarms, alarmStatus, distancesToTargets, speedMs,
    addAlarm, addActiveAlarm, removeActiveAlarm, clearActiveAlarms, addRecentStop,
  } = useAlarmStore();

  const { stopTracking } = useAlarmTracking();

  const [pendingStop, setPendingStop]         = useState<Stop | null>(null);
  const [radius, setRadius]                   = useState(DEFAULT_RADIUS_METERS);
  const [searchQuery, setSearchQuery]         = useState('');
  const [searchResults, setSearchResults]     = useState<GeocodingResult[]>([]);
  const [searching, setSearching]             = useState(false);
  const [recentLocs, setRecentLocs]           = useState<SavedLocation[]>([]);
  const [nameModalVisible, setNameModalVisible] = useState(false);
  const [pendingName, setPendingName]          = useState('');

  const currentCoords = location.coordinates;
  const isActive      = alarmStatus === 'tracking' || alarmStatus === 'searching';
  const canAddMore    = activeAlarms.length < MAX_ACTIVE_ALARMS;

  useEffect(() => {
    StorageService.getRecentLocations().then(setRecentLocs);
  }, []);

  // Pan map to user location on first fix
  useEffect(() => {
    if (currentCoords && mapRef.current) {
      mapRef.current.animateToRegion({
        ...currentCoords,
        latitudeDelta: 0.02, longitudeDelta: 0.02,
      }, 800);
    }
  }, [!!currentCoords]);

  // ─── Address search (debounced) ──────────────────────────────────────────────
  const handleSearchChange = useCallback((text: string) => {
    setSearchQuery(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (text.trim().length < 3) { setSearchResults([]); return; }

    searchTimer.current = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await searchAddress(text);
        setSearchResults(results);
      } catch { setSearchResults([]); }
      finally { setSearching(false); }
    }, 600);
  }, []);

  const selectSearchResult = useCallback((result: GeocodingResult) => {
    const stop: Stop = {
      id: `search-${++stopIdCounter}`,
      name: result.name,
      coordinates: result.coordinates,
    };
    setPendingStop(stop);
    setSearchResults([]);
    setSearchQuery(result.name);
    mapRef.current?.animateToRegion({
      ...result.coordinates,
      latitudeDelta: 0.01, longitudeDelta: 0.01,
    }, 600);
  }, []);

  // ─── Map tap → reverse geocode + name dialog ─────────────────────────────────
  const handleMapPress = useCallback(async (e: any) => {
    if (!canAddMore && !isActive) return;
    const coords: Coordinates = e.nativeEvent.coordinate;

    // Reverse geocode for auto name, user can still override
    let autoName = 'Seçili Nokta';
    try { autoName = await reverseGeocode(coords); } catch {}

    setPendingStop({ id: `pin-${++stopIdCounter}`, name: autoName, coordinates: coords });
    setPendingName(autoName);
    setSearchResults([]);
    setSearchQuery('');
  }, [canAddMore, isActive]);

  // ─── Alarm add flow ───────────────────────────────────────────────────────────
  const openNameModal = useCallback(() => {
    if (!pendingStop) return;
    setPendingName(pendingStop.name);
    setNameModalVisible(true);
  }, [pendingStop]);

  const confirmAndStartAlarm = useCallback(async (name: string) => {
    if (!pendingStop) return;

    if (!canAddMore) {
      Alert.alert('Maksimum Nokta', `Aynı anda en fazla ${MAX_ACTIVE_ALARMS} nokta takip edilebilir.`);
      return;
    }

    const namedStop: Stop = { ...pendingStop, name: name.trim() || pendingStop.name };
    const alarm = addAlarm(namedStop, radius);
    addActiveAlarm(alarm);
    addRecentStop(namedStop);

    const saved: SavedLocation = {
      id: namedStop.id, name: namedStop.name,
      lat: namedStop.coordinates.latitude, lng: namedStop.coordinates.longitude,
      radius, createdAt: Date.now(),
    };
    await StorageService.saveRecentLocation(saved);
    setRecentLocs(await StorageService.getRecentLocations());
    setPendingStop(null);
    setSearchQuery('');
  }, [pendingStop, radius, canAddMore, addAlarm, addActiveAlarm, addRecentStop]);

  const handleSetAlarm = useCallback(() => {
    if (!pendingStop) return;
    openNameModal();
  }, [pendingStop, openNameModal]);

  // ─── Reuse saved alarm ────────────────────────────────────────────────────────
  const handleChipPress = useCallback((loc: SavedLocation) => {
    const stop: Stop = {
      id: `recent-${++stopIdCounter}`,
      name: loc.name,
      coordinates: { latitude: loc.lat, longitude: loc.lng },
    };
    mapRef.current?.animateToRegion({
      latitude: loc.lat, longitude: loc.lng,
      latitudeDelta: 0.01, longitudeDelta: 0.01,
    }, 600);
    setPendingStop(stop);
    setPendingName(loc.name);
    setRadius(loc.radius);
  }, []);

  // ─── Restart a past saved alarm directly ─────────────────────────────────────
  const handleRestoreAlarm = useCallback(async (savedAlarm: typeof alarms[0]) => {
    if (!canAddMore) {
      Alert.alert('Maksimum Nokta', `Aynı anda en fazla ${MAX_ACTIVE_ALARMS} nokta.`);
      return;
    }
    addActiveAlarm(savedAlarm);
    mapRef.current?.animateToRegion({
      ...savedAlarm.stop.coordinates,
      latitudeDelta: 0.01, longitudeDelta: 0.01,
    }, 600);
  }, [canAddMore, addActiveAlarm]);

  const handleChipLongPress = useCallback((loc: SavedLocation) => {
    Alert.alert('Sil', `"${loc.name}" son kullanılanlardan silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil', style: 'destructive',
        onPress: async () => {
          await StorageService.deleteRecentLocation(loc.id);
          setRecentLocs(await StorageService.getRecentLocations());
        },
      },
    ]);
  }, []);

  const handleCancelAlarm = useCallback((id: string) => removeActiveAlarm(id), [removeActiveAlarm]);

  const handleCancelAll = useCallback(async () => {
    await stopTracking();
    await AlarmService.cancelAll();
    clearActiveAlarms();
    setPendingStop(null);
    setSearchQuery('');
  }, [stopTracking, clearActiveAlarms]);

  const distToPending = pendingStop && currentCoords
    ? haversineDistance(currentCoords, pendingStop.coordinates)
    : null;

  // ─── Render ───────────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        showsUserLocation
        showsMyLocationButton
        onPress={handleMapPress}
        initialRegion={{
          latitude:  currentCoords?.latitude  ?? 41.015137,
          longitude: currentCoords?.longitude ?? 28.979530,
          latitudeDelta: 0.05, longitudeDelta: 0.05,
        }}
      >
        {activeAlarms.map((alarm, idx) => {
          const color = ALARM_COLORS[idx % ALARM_COLORS.length];
          return (
            <React.Fragment key={alarm.id}>
              <Marker coordinate={alarm.stop.coordinates} title={alarm.stop.name} pinColor={color} />
              <Circle
                center={alarm.stop.coordinates} radius={alarm.radiusMeters}
                fillColor={color + '22'} strokeColor={color} strokeWidth={2}
              />
            </React.Fragment>
          );
        })}
        {pendingStop && !isActive && (
          <>
            <Marker
              coordinate={pendingStop.coordinates} title={pendingStop.name}
              pinColor={ALARM_COLORS[activeAlarms.length % ALARM_COLORS.length]}
            />
            <Circle
              center={pendingStop.coordinates} radius={radius}
              fillColor={Colors.primary + '22'} strokeColor={Colors.primary} strokeWidth={2}
            />
          </>
        )}
      </MapView>

      {/* ── Active status panel ───────────────────────────────────────────── */}
      {isActive ? (
        <View style={styles.activePanel}>
          {speedMs > 0 && (
            <View style={styles.speedBadge}>
              <Text style={styles.speedText}>{speedLabel(speedMs)} · {Math.round(speedMs * 3.6)} km/h</Text>
            </View>
          )}
          {activeAlarms.map((alarm, idx) => {
            const color = ALARM_COLORS[idx % ALARM_COLORS.length];
            const dist  = distancesToTargets[alarm.id];
            return (
              <View key={alarm.id} style={styles.activeRow}>
                <View style={[styles.activeDot, { backgroundColor: color }]} />
                <View style={styles.activeInfo}>
                  <Text style={styles.activeStopName} numberOfLines={1}>{alarm.stop.name}</Text>
                  {dist !== undefined && (
                    <Text style={[styles.activeDist, { color }]}>{formatDistance(dist)} uzakta</Text>
                  )}
                </View>
                <TouchableOpacity style={styles.cancelOne} onPress={() => handleCancelAlarm(alarm.id)}>
                  <Text style={styles.cancelOneText}>✕</Text>
                </TouchableOpacity>
              </View>
            );
          })}
          <View style={styles.activeFoot}>
            {canAddMore && (
              <TouchableOpacity style={styles.addMoreBtn}
                onPress={() => Alert.alert('Nokta Ekle', 'Haritaya dokunarak yeni nokta seç.')}>
                <Text style={styles.addMoreText}>+ Nokta Ekle</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.cancelAllBtn} onPress={handleCancelAll}>
              <Text style={styles.cancelAllText}>Tümünü İptal</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        /* ── Selection panel ──────────────────────────────────────────────── */
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.panel}
        >
          {/* Adres arama */}
          <View style={styles.searchRow}>
            <TextInput
              style={styles.searchInput}
              placeholder="Adres ara veya haritaya dokun..."
              placeholderTextColor={Colors.textMuted}
              value={searchQuery}
              onChangeText={handleSearchChange}
              returnKeyType="search"
            />
            {searching && <ActivityIndicator color={Colors.primary} style={{ marginRight: 4 }} />}
          </View>

          {/* Arama sonuçları */}
          {searchResults.length > 0 && (
            <View style={styles.resultsList}>
              {searchResults.map(r => (
                <TouchableOpacity key={r.id} style={styles.resultItem} onPress={() => selectSearchResult(r)}>
                  <Text style={styles.resultName}>📍 {r.name}</Text>
                  <Text style={styles.resultAddr} numberOfLines={1}>{r.fullAddress}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Son kullanılanlar */}
          {recentLocs.length > 0 && searchResults.length === 0 && (
            <View style={styles.chipSection}>
              <Text style={styles.chipHeader}>Son Kullanılanlar</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
                {recentLocs.map(loc => (
                  <TouchableOpacity
                    key={loc.id} style={styles.chip}
                    onPress={() => handleChipPress(loc)}
                    onLongPress={() => handleChipLongPress(loc)}
                    delayLongPress={500}
                  >
                    <Text style={styles.chipText}>📍 {loc.name}</Text>
                    <Text style={styles.chipRadius}>{loc.radius} m</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Kaydedilmiş alarmlar */}
          {alarms.length > 0 && searchResults.length === 0 && !pendingStop && (
            <View style={styles.chipSection}>
              <Text style={styles.chipHeader}>Kayıtlı Alarmlarım</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
                {alarms.slice(0, 8).map(alarm => (
                  <TouchableOpacity
                    key={alarm.id} style={[styles.chip, styles.savedChip]}
                    onPress={() => handleRestoreAlarm(alarm)}
                  >
                    <Text style={styles.chipText}>⏰ {alarm.stop.name}</Text>
                    <Text style={styles.chipRadius}>{alarm.radiusMeters} m</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Seçili nokta */}
          {pendingStop ? (
            <>
              <View style={styles.stopInfoRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stopName}>📍 {pendingStop.name}</Text>
                  {distToPending !== null && (
                    <Text style={styles.stopDist}>{formatDistance(distToPending)} uzakta</Text>
                  )}
                </View>
                <TouchableOpacity style={styles.renameBtn} onPress={openNameModal}>
                  <Text style={styles.renameBtnText}>✏️ Yeniden Adlandır</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.radiusRow}>
                <Text style={styles.radiusLabel}>Alarm mesafesi:</Text>
                <View style={styles.radiusChips}>
                  {RADIUS_OPTIONS.map(opt => (
                    <TouchableOpacity
                      key={opt.value}
                      style={[styles.radiusChip, radius === opt.value && styles.radiusChipActive]}
                      onPress={() => setRadius(opt.value)}
                    >
                      <Text style={[styles.radiusChipText, radius === opt.value && styles.radiusChipTextActive]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TouchableOpacity style={styles.alarmBtn} onPress={handleSetAlarm}>
                <Text style={styles.alarmBtnText}>⏰ Alarmı Başlat</Text>
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.hint}>
              <Text style={styles.hintEmoji}>👆</Text>
              <Text style={styles.hintText}>Haritaya dokun veya adres ara</Text>
            </View>
          )}
        </KeyboardAvoidingView>
      )}

      {/* ── Nokta adlandırma modalı ────────────────────────────────────────── */}
      <Modal transparent visible={nameModalVisible} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Noktaya İsim Ver</Text>
            <TextInput
              style={styles.modalInput}
              value={pendingName}
              onChangeText={setPendingName}
              placeholder="Kadıköy İskele, İş Yeri..."
              placeholderTextColor={Colors.textMuted}
              autoFocus
              selectTextOnFocus
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setNameModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirm}
                onPress={() => {
                  setNameModalVisible(false);
                  confirmAndStartAlarm(pendingName);
                }}
              >
                <Text style={styles.modalConfirmText}>Tamam</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  map: { flex: 1 },

  // Active panel
  activePanel: {
    backgroundColor: Colors.bgCard,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 16, gap: 10,
    borderTopWidth: 1.5, borderColor: Colors.success + '80',
  },
  speedBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.warning + '22', borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: Colors.warning + '60',
  },
  speedText: { color: Colors.warning, fontSize: 11, fontWeight: '800' },
  activeRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.bgCardLight, borderRadius: 14,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  activeDot: { width: 10, height: 10, borderRadius: 5 },
  activeInfo: { flex: 1 },
  activeStopName: { color: Colors.text, fontSize: 14, fontWeight: '800' },
  activeDist: { fontSize: 18, fontWeight: '900', marginTop: 1 },
  cancelOne: { padding: 6 },
  cancelOneText: { color: Colors.textMuted, fontSize: 16, fontWeight: '700' },
  activeFoot: { flexDirection: 'row', gap: 8, marginTop: 4 },
  addMoreBtn: {
    flex: 1, backgroundColor: Colors.primaryGlow,
    borderRadius: 14, padding: 10, alignItems: 'center',
    borderWidth: 1.5, borderColor: Colors.primary + '80',
  },
  addMoreText: { color: Colors.primary, fontSize: 13, fontWeight: '800' },
  cancelAllBtn: {
    backgroundColor: Colors.danger + '18', borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1.5, borderColor: Colors.danger + '60',
  },
  cancelAllText: { color: Colors.danger, fontSize: 13, fontWeight: '800' },

  // Selection panel
  panel: {
    backgroundColor: Colors.bgCard,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 16, gap: 12,
    borderTopWidth: 1, borderColor: Colors.border,
  },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: {
    flex: 1, backgroundColor: Colors.bgCardLight,
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10,
    color: Colors.text, fontSize: 14,
    borderWidth: 1, borderColor: Colors.border,
  },
  resultsList: {
    backgroundColor: Colors.bgCardLight, borderRadius: 14,
    borderWidth: 1, borderColor: Colors.border, overflow: 'hidden',
    maxHeight: 200,
  },
  resultItem: {
    padding: 12, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  resultName: { color: Colors.text, fontSize: 13, fontWeight: '700' },
  resultAddr: { color: Colors.textMuted, fontSize: 11, marginTop: 2 },

  chipSection: { gap: 6 },
  chipHeader: {
    color: Colors.textMuted, fontSize: 11, fontWeight: '800',
    textTransform: 'uppercase', letterSpacing: 1,
  },
  chipScroll: { gap: 8, paddingVertical: 2 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.bgCardLight, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8,
    borderWidth: 1.5, borderColor: Colors.border,
  },
  savedChip: { borderColor: Colors.success + '60', backgroundColor: Colors.success + '10' },
  chipText: { color: Colors.text, fontSize: 13, fontWeight: '700' },
  chipRadius: { color: Colors.textMuted, fontSize: 11, fontWeight: '600' },

  stopInfoRow: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
  },
  stopName: { color: Colors.text, fontSize: 15, fontWeight: '800' },
  stopDist: { color: Colors.primary, fontSize: 12, fontWeight: '700', marginTop: 2 },
  renameBtn: {
    backgroundColor: Colors.bgCardLight, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 6,
    borderWidth: 1, borderColor: Colors.border,
  },
  renameBtnText: { color: Colors.textSub, fontSize: 12, fontWeight: '700' },

  radiusRow: { gap: 8 },
  radiusLabel: {
    color: Colors.textSub, fontSize: 12, fontWeight: '700',
    textTransform: 'uppercase', letterSpacing: 1,
  },
  radiusChips: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  radiusChip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
    backgroundColor: Colors.bgCardLight, borderWidth: 1.5, borderColor: Colors.border,
  },
  radiusChipActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryGlow },
  radiusChipText: { color: Colors.textSub, fontSize: 12, fontWeight: '700' },
  radiusChipTextActive: { color: Colors.primary },

  alarmBtn: {
    backgroundColor: Colors.primaryDark, borderRadius: 18,
    padding: 16, alignItems: 'center',
  },
  alarmBtnText: { color: Colors.white, fontSize: 16, fontWeight: '900' },

  hint: { alignItems: 'center', paddingVertical: 12, gap: 6 },
  hintEmoji: { fontSize: 28 },
  hintText: { color: Colors.textMuted, fontSize: 14, fontWeight: '600' },

  // Name modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center', alignItems: 'center', padding: 24,
  },
  modalBox: {
    width: '100%', backgroundColor: Colors.bgCard,
    borderRadius: 20, padding: 20, gap: 16,
    borderWidth: 1, borderColor: Colors.border,
  },
  modalTitle: { color: Colors.text, fontSize: 17, fontWeight: '900', textAlign: 'center' },
  modalInput: {
    backgroundColor: Colors.bgCardLight, borderRadius: 14,
    padding: 12, color: Colors.text, fontSize: 15,
    borderWidth: 1, borderColor: Colors.border,
  },
  modalBtns: { flexDirection: 'row', gap: 10 },
  modalCancel: {
    flex: 1, backgroundColor: Colors.bgCardLight,
    borderRadius: 14, padding: 12, alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border,
  },
  modalCancelText: { color: Colors.textSub, fontSize: 14, fontWeight: '700' },
  modalConfirm: {
    flex: 1, backgroundColor: Colors.primaryDark,
    borderRadius: 14, padding: 12, alignItems: 'center',
  },
  modalConfirmText: { color: Colors.white, fontSize: 14, fontWeight: '900' },
});
