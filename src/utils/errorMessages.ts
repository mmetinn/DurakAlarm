/** Maps BackgroundGeolocation error codes and common error strings to
 *  user-friendly Turkish messages. */

export const LocationErrors = {
  PERMISSION_DENIED:
    'Konum izni reddedildi. Uygulamanın konumunuza erişebilmesi için ayarlara gidin ve "Her Zaman İzin Ver" seçin.',
  PERMISSION_WHEN_IN_USE_ONLY:
    'Alarm yalnızca uygulama açıkken çalışabilir. Arka planda da çalışması için ayarlardan "Her Zaman İzin Ver" seçin.',
  GPS_DISABLED:
    'Konum servisleri kapalı. Lütfen telefon ayarlarından GPS\'i açın.',
  GPS_TIMEOUT:
    'Konum alınamadı — GPS sinyali çok zayıf. Açık bir alana geçin ve tekrar deneyin.',
  BACKGROUND_SERVICE_FAILED:
    'Arka plan servisi başlatılamadı. Telefonu yeniden başlatıp tekrar deneyin.',
  NETWORK_ERROR:
    'İnternet bağlantısı yok. Konum takibi yalnızca GPS ile devam eder.',
  UNKNOWN:
    'Beklenmedik bir hata oluştu. Uygulamayı yeniden başlatın.',
} as const;

export type LocationErrorKey = keyof typeof LocationErrors;

/** Returns a Turkish message for the given raw error */
export function friendlyLocationError(raw: unknown): string {
  if (typeof raw !== 'string' && !(raw instanceof Error)) {
    return LocationErrors.UNKNOWN;
  }
  const msg = String(raw).toLowerCase();

  if (msg.includes('permission') || msg.includes('authorization') || msg.includes('1')) {
    return LocationErrors.PERMISSION_DENIED;
  }
  if (msg.includes('gps') || msg.includes('disabled') || msg.includes('2')) {
    return LocationErrors.GPS_DISABLED;
  }
  if (msg.includes('timeout') || msg.includes('408') || msg.includes('3')) {
    return LocationErrors.GPS_TIMEOUT;
  }
  if (msg.includes('service') || msg.includes('foreground')) {
    return LocationErrors.BACKGROUND_SERVICE_FAILED;
  }
  if (msg.includes('network') || msg.includes('internet')) {
    return LocationErrors.NETWORK_ERROR;
  }
  return LocationErrors.UNKNOWN;
}
