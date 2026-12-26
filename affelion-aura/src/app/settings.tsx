import * as React from 'react';
import { debugPanelEnabled } from '../features/debug/debugFlag';
import { DISCLAIMER } from '../core/disclaimer';
import { formatDate } from '../ui/format';
import { Alert, Linking, Pressable, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Screen, Text } from '../ui/components';
import { colors, space, TAP_TARGET } from '../ui/theme';
import { useAppActions, useAppState } from '../features/store/AppStore';
import { PLANS, freeScanStatus } from '../services/entitlements';
import { FREE_SCANS_ENABLED } from '../services/freeTier';
import { useNow } from '../ui/useNow';
import { PRIVACY_URL, SUPPORT_URL, TERMS_URL, openLink } from '../services/links';
import { getSetting, setSetting } from '../services/storage';
import { DAILY_REMINDER_HOUR, setDailyReminder } from '../services/reminders';

const DAILY_REMINDER_KEY = 'reminder.daily';

export default function Settings() {
  const { entitlement, nextFreeScanAt, canScan } = useAppState();
  // The daily reminder is off until the person turns it on here.
  const [daily, setDaily] = React.useState(false);
  React.useEffect(() => {
    getSetting(DAILY_REMINDER_KEY)
      .then((v) => setDaily(v === '1'))
      .catch(() => {});
  }, []);
  const toggleDaily = async (on: boolean) => {
    setDaily(on);
    const result = await setDailyReminder(on);
    setDaily(result);
    await setSetting(DAILY_REMINDER_KEY, result ? '1' : '0').catch(() => {});
    if (on && !result) {
      Alert.alert('Notifications are off', 'To get a daily reminder, allow notifications for Affelion Halo in your iPhone Settings.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open Settings', onPress: () => void Linking.openSettings() },
      ]);
    }
  };
  const now = useNow();
  const { manageSubscriptions, restore, deleteAllData } = useAppActions();
  const plan = PLANS.find((p) => p.id === entitlement.plan);

  const confirmDelete = () => {
    Alert.alert('Delete all data?', 'Every scan, photo, portrait, practice session and setting on this device will be removed. This cannot be undone. Your plan is not affected.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete everything', style: 'destructive', onPress: () => void deleteAllData() },
    ]);
  };

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={12} style={TAP_TARGET} onPress={() => router.back()}>
          <Text variant="eyebrow" color={colors.bone70}>
            ← Back
          </Text>
        </Pressable>
      </View>
      <Text variant="display" style={{ marginTop: space.xl }}>
        Settings
      </Text>
      <Button label="How it works" variant="ghost" arrow onPress={() => router.push('/how')} style={{ marginTop: space.md }} />

      <Card style={{ marginTop: space.xl }}>
        <Text variant="eyebrow" color={colors.bone60}>
          Plan
        </Text>
        <Text variant="heading" style={{ marginTop: space.sm }}>
          {entitlement.isPro ? `Pro · ${plan?.title ?? ''}` : FREE_SCANS_ENABLED ? 'Free' : 'No plan'}
        </Text>
        <Text variant="bodySmall" color={colors.bone70} style={{ marginTop: 4 }}>
          {entitlement.isPro
            ? entitlement.expiresAt
              ? `Renews or ends ${formatDate(entitlement.expiresAt)}. You can cancel any time and keep Pro until that date.`
              : 'Lifetime access. Nothing renews.'
            : FREE_SCANS_ENABLED
              ? `${freeScanStatus(nextFreeScanAt, now)}. First scan free, then one free scan a week. Pro is unlimited.`
              : canScan
                ? 'Your first scan is free. Pro adds the full breakdown, history, practice, Sasha, saving and sharing, and every scan after that. Yearly starts with a free week.'
                : 'Start Pro to scan, practice and see the full breakdown. Yearly starts with a free week.'}
        </Text>
        <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.lg }}>
          {entitlement.isPro ? (
            <Button label="Manage or cancel" variant="secondary" onPress={() => void manageSubscriptions()} style={{ flex: 1 }} />
          ) : (
            <Button label="See plans" onPress={() => router.push('/paywall')} style={{ flex: 1 }} />
          )}
          <Button
            label="Restore Purchases"
            variant="ghost"
            onPress={() =>
              void restore()
                .then((e) => Alert.alert(e.isPro ? 'Restored' : 'Nothing to restore', e.isPro ? 'Pro is active.' : 'No previous purchase was found for this Apple ID.'))
                .catch(() => Alert.alert('Could not restore', 'Check your connection and try again.'))
            }
          />
        </View>
      </Card>

      <Card style={{ marginTop: space.lg }}>
        <Text variant="eyebrow" color={colors.bone60}>
          Reminders
        </Text>
        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text variant="heading">Daily check-in reminder</Text>
            <Text variant="bodySmall" color={colors.bone70} style={{ marginTop: 4 }}>
              One quiet note each day at {DAILY_REMINDER_HOUR} AM. Off unless you turn it on.
            </Text>
          </View>
          <Switch
            value={daily}
            onValueChange={(on) => void toggleDaily(on)}
            accessibilityLabel="Daily check-in reminder"
            trackColor={{ false: colors.hairlineStrong, true: colors.fg }}
          />
        </View>
      </Card>

      <Card style={{ marginTop: space.lg }}>
        <Text variant="eyebrow" color={colors.bone60}>
          Privacy
        </Text>
        <Text variant="bodySmall" color={colors.bone70} style={{ marginTop: space.sm }}>
          Camera frames and sound are handled on this phone and then thrown away. Only the numbers from your scan, the settings that draw your portrait, and the photo you see with its outline are saved, here on your phone. Portraits leave the device only when you save or share them. If the guide is connected to a server, it receives the numbers from a scan and your question, never images or audio.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xl, marginTop: space.sm }}>
          <Button label="Privacy Policy" variant="ghost" arrow onPress={() => openLink(PRIVACY_URL)} />
          <Button label="Terms of Use" variant="ghost" arrow onPress={() => openLink(TERMS_URL)} />
          <Button label="Get help" variant="ghost" arrow onPress={() => openLink(SUPPORT_URL)} />
        </View>
        <Button label="Delete all data" variant="danger" onPress={confirmDelete} style={{ marginTop: space.lg }} />
      </Card>

      <Card style={{ marginTop: space.lg }}>
        <Text variant="eyebrow" color={colors.bone60}>
          About
        </Text>
        <Text variant="bodySmall" color={colors.bone70} style={{ marginTop: space.sm }}>
          Affelion Halo turns your heart rate, how much it varies, and the pitch of your voice into color and motion. It does not read energy fields or make predictions. Sasha, the guide, is an AI assistant that answers only from the color knowledge base and your own measurements. Her portrait is a generated image, not a photograph of a real person.
        </Text>
        <Text variant="bodySmall" color={colors.bone70} style={{ marginTop: space.md }}>
          {DISCLAIMER}
        </Text>
        <Text variant="caption" color={colors.bone30} style={{ marginTop: space.md }}>
          Version 1.0.0
        </Text>
        {debugPanelEnabled() ? <Button label="Debug (TestFlight only)" variant="ghost" arrow onPress={() => router.push('/debug')} /> : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: space.lg, marginTop: space.sm },
});
