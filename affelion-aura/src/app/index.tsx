import { Redirect } from 'expo-router';
import { useAppState } from '../features/store/AppStore';

/**
 * Where the app opens. New people see the short onboarding, then their first scan. Someone with
 * Pro, with portraits, or with the first scan still unused opens on Home. Only a person who used
 * the first scan, kept no portraits and has no Pro meets the paywall at launch.
 */
export default function Index() {
  const { onboardingDone, entitlement, scans, canScan } = useAppState();
  if (!onboardingDone) return <Redirect href="/onboarding" />;
  if (entitlement.isPro || scans.length > 0 || canScan) return <Redirect href="/home" />;
  return <Redirect href={{ pathname: '/paywall', params: { gate: '1' } }} />;
}
