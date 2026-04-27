// TODO: Replace stubs with a real analytics SDK:
//   Mixpanel:  import { Mixpanel } from 'mixpanel-react-native';
//   Amplitude: import { Amplitude } from '@amplitude/react-native';
//   Firebase:  import analytics from '@react-native-firebase/analytics';
//
// Pattern: call Analytics.track(event, props) everywhere; swap the
// implementation here once the SDK is chosen.

export type AnalyticsEvent =
  | 'alarm_started'
  | 'alarm_triggered'
  | 'alarm_cancelled'
  | 'premium_viewed'
  | 'premium_purchased'
  | 'permission_denied'
  | 'permission_granted'
  | 'battery_optimisation_prompted';

type Props = Record<string, string | number | boolean | undefined>;

function track(event: AnalyticsEvent, props?: Props): void {
  if (__DEV__) {
    console.log('[Analytics]', event, props ?? {});
  }
  // TODO: sdk.track(event, props);
}

function setUser(userId: string): void {
  if (__DEV__) console.log('[Analytics] setUser', userId);
  // TODO: sdk.identify(userId);
}

function setUserProperty(key: string, value: string): void {
  if (__DEV__) console.log('[Analytics] setUserProperty', key, value);
  // TODO: sdk.getPeople().set(key, value);
}

export const Analytics = { track, setUser, setUserProperty };
