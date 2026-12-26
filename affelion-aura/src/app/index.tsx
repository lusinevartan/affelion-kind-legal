import { Redirect } from 'expo-router';
import { useAppState } from '../features/store/AppStore';
import { FREE_SCANS_ENABLED } from '../services/freeTier';

/**
 * Where the app opens. New people see the short onboarding, then the paywall. Someone who has
 * Pro, or who has portraits from an earlier subscription, opens on Home.
 */
export default function Index() {
  const { onboardingDone, entitlement, scans } = useAppState();
  if (!onboardingDone) return <Redirect href="/onboarding" />;
  if (entitlement.isPro || scans.length > 0 || FREE_SCANS_ENABLED) return <Redirect href="/home" />;
  return <Redirect href={{ pathname: '/paywall', params: { gate: '1' } }} />;
}
