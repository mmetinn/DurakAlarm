export const Colors = {
  bg:          '#0d1117',
  bgCard:      '#161b22',
  bgCardLight: '#21262d',
  primary:     '#58a6ff',
  primaryDark: '#1f6feb',
  primaryGlow: '#58a6ff22',
  success:     '#3fb950',
  warning:     '#d29922',
  danger:      '#f85149',
  text:        '#e6edf3',
  textSub:     '#8b949e',
  textMuted:   '#484f58',
  border:      '#30363d',
  white:       '#ffffff',
};

export const DEFAULT_RADIUS_METERS = 500;

export const RADIUS_OPTIONS = [
  { label: '200 m', value: 200 },
  { label: '300 m', value: 300 },
  { label: '500 m', value: 500 },
  { label: '750 m', value: 750 },
  { label: '1 km',  value: 1000 },
];

export const LOCATION_UPDATE_INTERVAL_MS  = 5000;
export const LOCATION_FASTEST_INTERVAL_MS = 3000;

export const STORAGE_KEYS = {
  ALARMS:       '@DurakAlarm:alarms',
  SETTINGS:     '@DurakAlarm:settings',
  RECENTS:      '@DurakAlarm:recents',
  RECENT_LOCS:  '@DurakAlarm:recentLocations',
  FAVORITES:    '@DurakAlarm:favorites',
  ACTIVE_ALARM: '@DurakAlarm:activeAlarm',
};

export const MAX_RECENT_LOCATIONS = 5;
export const MAX_ACTIVE_ALARMS    = 3; // herkes 3 noktaya kadar

export const ALARM_COLORS = ['#58a6ff', '#3fb950', '#d29922'] as const;

// Notifee — her ses seçeneği için ayrı kanal (Android 8+'da kanal sesi değiştirilemez)
export const NOTIFEE_CHANNEL_TRACKING         = 'durak-tracking-v4';
export const NOTIFEE_ALARM_CHANNEL_DEFAULT    = 'durak-alarm-v4-default';
export const NOTIFEE_ALARM_CHANNEL_LOUD       = 'durak-alarm-v4-loud';
export const NOTIFEE_ALARM_CHANNEL_VIBRATE    = 'durak-alarm-v4-vibrate';

export const ALARM_SOUND_OPTIONS = [
  { id: 'default',  label: 'Varsayılan Alarm',  icon: '🔔' },
  { id: 'loud',     label: 'Yüksek Ses',        icon: '📢' },
  { id: 'vibrate',  label: 'Sadece Titreşim',   icon: '📳' },
] as const;

export type AlarmSoundOption = typeof ALARM_SOUND_OPTIONS[number]['id'];
