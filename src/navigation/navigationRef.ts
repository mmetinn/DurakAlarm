import { createNavigationContainerRef } from '@react-navigation/native';

export type RootTabParamList = {
  Harita: undefined;
  Alarm: undefined;
  Ayarlar: undefined;
};

export const navigationRef = createNavigationContainerRef<RootTabParamList>();

export function navigateTo(screen: keyof RootTabParamList): void {
  if (navigationRef.isReady()) {
    navigationRef.navigate(screen);
  }
}
