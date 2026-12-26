import * as React from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Button, Rule, Screen, Text } from '../ui/components';
import { colors, space } from '../ui/theme';
import { PLANS, purchasesAreSimulated, purchasesAvailable, type PlanId } from '../services/entitlements';
import { useAppActions, useAppState } from '../features/store/AppStore';
import { PRIVACY_URL, TERMS_URL, openLink } from '../services/links';
import { noWidow } from '../ui/format';
import { trialButton, trialLength, trialTerms, type Trial } from '../services/trial';

/** What Pro adds, in plain words. Four lines, no more. */
export const BENEFITS = [
  'Your color, as often as you like',
  'The full breakdown behind every color',
  'Your history, and how it moves',
  'Sasha, your guide, plus clean exports',
];

/** The first-time headline: the free trial when the store offers one, in plain words. */
export function gateHeadline(trial: Trial | null): string {
  if (!trial) return 'Find your color.';
  if ((trial.unit === 'day' && trial.count === 7) || (trial.unit === 'week' && trial.count === 1)) return 'Start your free week.';
  return `Try it free for ${trialLength(trial)}.`;
}

/** Closing always goes back to where the person was: the portrait, when it opened from one. */
function close(from: string | undefined) {
  if (router.canGoBack()) router.back();
  else if (from) router.replace({ pathname: '/portrait/[id]', params: { id: from } });
  else router.replace('/home');
}

/**
 * The paywall, set like a price list on the table: no countdowns, no badges shouting, the
 * annual plan marked best value in words, cancel and restore in plain sight. Annual and
 * monthly are listed; the one-time purchase sits behind a quiet link so the choice stays
 * simple. Opened with `gate`, it is the first-time paywall after onboarding: Affelion Halo is
 * pay first, so it has no close button and cannot be swiped away. Restore stays in reach.
 */
/** The renewal sentence Apple and Google ask for, in plain words, at a readable size. */
export function renewalTerms(plan: PlanId, trial: boolean): string {
  const account = Platform.OS === 'android' ? 'Google Play account' : 'Apple ID';
  if (plan === 'lifetime') return `One payment to your ${account}. It never renews.`;
  if (trial) return `Payment is charged to your ${account} when the free trial ends unless you cancel at least 24 hours before. Renews automatically. Cancel anytime in Settings.`;
  return `Payment is charged to your ${account} when you confirm. Renews automatically unless you cancel at least 24 hours before the period ends. Cancel anytime in Settings.`;
}

export default function Paywall() {
  const { from, gate: gateParam } = useLocalSearchParams<{ from?: string; gate?: string }>();
  const gate = gateParam === '1';
  const { entitlement, prices, pricesStatus } = useAppState();
  const { purchase, restore, manageSubscriptions, refreshPrices } = useAppActions();
  const pricesReady = pricesStatus === 'ready';
  const [plan, setPlan] = React.useState<PlanId>('annual');
  const [busy, setBusy] = React.useState(false);
  const [showOnce, setShowOnce] = React.useState(false);
  const listedPlans = React.useMemo(() => {
    const order: PlanId[] = showOnce ? ['annual', 'monthly', 'lifetime'] : ['annual', 'monthly'];
    // A store build lists only what the store actually offers, at the store's price.
    const simulated = purchasesAreSimulated();
    return order
      .map((id) => PLANS.find((p) => p.id === id))
      .filter((p): p is (typeof PLANS)[number] => !!p && (simulated || !!prices[p.id]));
  }, [showOnce, prices]);
  // A free trial appears only when the store offers one on the chosen plan to this person.
  const trial = prices[plan]?.trial ?? null;
  // The headline follows the yearly plan's offer, so it does not change as the person taps plans.
  const headline = gate ? gateHeadline(prices.annual?.trial ?? null) : 'Keep your Halo.';
  // After paying or restoring, a first-time person goes Home, where one tap starts the scan.
  const done = () => {
    if (gate) router.replace('/home');
    else if (from) router.replace({ pathname: '/report/[id]', params: { id: from } });
    else close(from);
  };

  const buy = async () => {
    try {
      setBusy(true);
      const e = await purchase(plan);
      if (e.isPro) done();
    } catch (err) {
      Alert.alert('Purchase did not complete', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <Stack.Screen options={{ gestureEnabled: !gate }} />
      <View style={styles.header}>
        <Text variant="eyebrow" color={colors.bone70}>
          Affelion Halo Pro
        </Text>
        {gate ? null : (
          <Pressable accessibilityRole="button" accessibilityLabel="Not now, close" hitSlop={12} onPress={() => close(from)} style={styles.close}>
            <Text variant="eyebrow" color={colors.bone70}>
              Not now
            </Text>
            <Text variant="heading" color={colors.bone} style={{ fontSize: 20, lineHeight: 22 }}>
              ✕
            </Text>
          </Pressable>
        )}
      </View>

      <Text variant="display" accessibilityRole="header" style={{ marginTop: space.xxxl }}>
        {noWidow(headline)}
      </Text>
      {gate && prices.annual?.trial ? (
        <Text variant="bodySmall" color={colors.bone70} style={{ marginTop: space.md, maxWidth: 340 }}>
          Cancel in Settings at least a day before it ends and you pay nothing.
        </Text>
      ) : null}
      <View style={{ marginTop: space.lg, gap: space.sm, maxWidth: 340 }}>
        {BENEFITS.map((b) => (
          <View key={b} style={styles.benefit}>
            <Text variant="mono" color={colors.bone50}>
              +
            </Text>
            <Text variant="bodySmall" color={colors.bone70} style={{ flex: 1 }}>
              {b}
            </Text>
          </View>
        ))}
      </View>

      {!pricesReady ? (
        <View style={{ marginTop: space.xxl }} accessibilityLiveRegion="polite">
          <Rule />
          <Text variant="heading" style={{ marginTop: space.lg }}>
            {pricesStatus === 'loading' ? 'Loading prices…' : 'We could not load prices.'}
          </Text>
          {pricesStatus === 'unavailable' ? (
            <>
              <Text variant="bodySmall" color={colors.bone70} style={{ marginTop: space.sm }}>
                Check your connection and try again. Nothing has been charged.
              </Text>
              <Button label="Try again" variant="secondary" onPress={() => void refreshPrices()} style={{ marginTop: space.lg, alignSelf: 'flex-start' }} />
            </>
          ) : null}
        </View>
      ) : (
      <View style={{ marginTop: space.xxl }}>
        <Rule />
        {listedPlans.map((listed) => {
          // The store's own price, in the person's currency, wins over the listed figure.
          const store = prices[listed.id];
          const p = store ? { ...listed, price: store.price, perMonth: store.perMonth ? `${store.perMonth} / month` : listed.id === 'annual' ? null : listed.perMonth } : listed;
          const selected = p.id === plan;
          const offer = store?.trial ?? null;
          return (
            <View key={p.id}>
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${p.title}, ${offer ? trialTerms(offer, p.price, p.period) : `${p.price} ${p.period}`}${p.recommended ? ', best value' : ''}`}
                onPress={() => setPlan(p.id)}
                style={styles.plan}
              >
                <View style={styles.planLeft}>
                  <Text variant="mono" color={selected ? colors.bone : colors.bone50}>
                    {selected ? '●' : '○'}
                  </Text>
                  <View style={{ flex: 1 }}>
                    <Text variant="heading">
                      {p.title}
                      {p.recommended ? <Text variant="mono" color={colors.fg60}>{'   best value'}</Text> : null}
                    </Text>
                    <Text variant="caption" color={colors.bone50} style={{ marginTop: 2 }}>
                      {offer ? trialTerms(offer, p.price, p.period) : p.note}
                    </Text>
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text variant="title" style={{ fontSize: 24, lineHeight: 26 }}>
                    {p.price}
                  </Text>
                  <Text variant="mono" color={colors.bone50}>
                    {p.perMonth ?? p.period}
                  </Text>
                </View>
              </Pressable>
              <Rule />
            </View>
          );
        })}
      </View>
      )}

      {pricesReady && !showOnce ? (
        <Button label="Prefer to pay once?" variant="ghost" onPress={() => setShowOnce(true)} style={{ alignSelf: 'flex-start', marginTop: space.sm }} />
      ) : null}

      <Button
        label={entitlement.isPro ? 'You already have Pro' : !purchasesAvailable() ? 'Purchases are not available in this build' : trial ? trialButton(trial) : 'Continue'}
        onPress={() => void buy()}
        loading={busy}
        disabled={entitlement.isPro || !purchasesAvailable() || !pricesReady}
        block
        style={{ marginTop: space.lg }}
      />

      <Text variant="bodySmall" color={colors.bone70} style={{ marginTop: space.lg }}>
        {renewalTerms(plan, !!trial)}
      </Text>
      <View style={{ flexDirection: 'row', gap: space.xl, marginTop: space.sm }}>
        <Button label="Restore Purchases" variant="ghost" onPress={() =>
            void restore()
              .then((e) => {
                Alert.alert(e.isPro ? 'Restored' : 'Nothing to restore', e.isPro ? 'Pro is active.' : 'No previous purchase was found for this account.');
                if (e.isPro) done();
              })
              .catch(() => Alert.alert('Could not restore', 'Check your connection and try again.'))
          } />
        <Button label="Manage or cancel" variant="ghost" onPress={() => void manageSubscriptions()} />
      </View>
      <View style={{ flexDirection: 'row', gap: space.xl }}>
        <Button label="Terms of Use" variant="ghost" onPress={() => openLink(TERMS_URL)} />
        <Button label="Privacy Policy" variant="ghost" onPress={() => openLink(PRIVACY_URL)} />
      </View>
      {/* Device test builds only. Never in Release (no simulation there) or the web review build. */}
      {purchasesAreSimulated() && Platform.OS !== 'web' ? (
        <Text variant="mono" color={colors.bone30} style={{ marginTop: space.xl }}>
          Test build · purchases simulated · no payment taken
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  close: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingVertical: space.lg, minHeight: 72 },
  benefit: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  planLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, flex: 1 },
});
