import * as React from 'react';
import { formatDate, formatDateTime } from '../ui/format';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Button, Card, Rule, Screen, Text } from '../ui/components';
import { colors, space, TAP_TARGET } from '../ui/theme';
import { useAppState } from '../features/store/AppStore';
import { AURA_COLORS } from '../core/color/palette';
import { Sparkline } from '../features/history/Sparkline';

/**
 * History and trends. Pro sees everything. Someone whose Pro has ended can still look back at
 * their own portraits; trends and practice sessions stay Pro. Anyone who never had Pro is handed
 * to the paywall.
 */
export default function History() {
  const { scans, entitlement, practices, everPro } = useAppState();
  const allowed = entitlement.isPro || everPro;
  React.useEffect(() => {
    if (!allowed) router.replace('/paywall');
  }, [allowed]);
  if (!allowed) return <Screen>{null}</Screen>;
  const chronological = [...scans].reverse();
  const bpm = chronological.map((s) => s.heart.bpm);
  const rmssd = chronological.map((s) => s.heart.rmssd);

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={12} style={TAP_TARGET} onPress={() => router.back()}>
          <Text variant="eyebrow" color={colors.bone70}>
            ← Back
          </Text>
        </Pressable>
        <Text variant="eyebrow" color={colors.bone50}>
          {scans.length} {scans.length === 1 ? 'portrait' : 'portraits'}
        </Text>
      </View>
      <Text variant="display" style={{ marginTop: space.xl }}>
        History
      </Text>

      {entitlement.isPro ? (
        scans.length >= 2 ? (
          <Card style={{ marginTop: space.xl, gap: space.lg }}>
            <View>
              <Text variant="eyebrow" color={colors.bone60}>
                HEART RATE · BPM
              </Text>
              <Sparkline values={bpm} tint={colors.bone} />
            </View>
            <View>
              <Text variant="eyebrow" color={colors.bone60}>
                HEARTBEAT VARIATION · MS
              </Text>
              <Sparkline values={rmssd} tint={colors.clay} />
            </View>
            <Text variant="caption" color={colors.bone50}>
              Trends work best when your scans are alike: same time of day, sitting down, after a minute of rest.
            </Text>
          </Card>
        ) : (
          <Text variant="bodySmall" color={colors.bone50} style={{ marginTop: space.lg }}>
            Trends appear after your second scan.
          </Text>
        )
      ) : (
        <Card style={{ marginTop: space.xl }}>
          <Text variant="heading">Trends are part of Pro</Text>
          <Text variant="bodySmall" color={colors.bone70} style={{ marginTop: space.sm }}>
            Your portraits stay here. Pro shows how your pulse and heartbeat variation change from scan to scan, and adds new scans.
          </Text>
          <Button label="See plans" variant="secondary" onPress={() => router.push('/paywall')} style={{ marginTop: space.lg }} />
        </Card>
      )}

      {entitlement.isPro && practices.length > 0 ? (
        <Card style={{ marginTop: space.xl }}>
          <Text variant="eyebrow" color={colors.bone60}>
            Practice sessions
          </Text>
          {practices.slice(0, 8).map((p) => (
            <View key={p.id} style={styles.practiceRow} accessible accessibilityLabel={`Practice on ${formatDate(p.createdAt)}, steady rhythm score ${Math.round(p.before.coherence * 100)} to ${Math.round(p.after.coherence * 100)}`}>
              <View style={{ flex: 1 }}>
                <Text variant="bodySmall">{formatDate(p.createdAt)} · {Math.round(p.durationSec / 60)} min at {p.breathsPerMinute}/min</Text>
                <Text variant="caption" color={colors.bone50}>
                  variation {Math.round(p.before.rmssd)} → {Math.round(p.after.rmssd)} ms · {Math.round(p.highCoherenceSec)} s in a steady rhythm
                </Text>
              </View>
              <Text variant="heading">{Math.round(p.before.coherence * 100)} → {Math.round(p.after.coherence * 100)}</Text>
            </View>
          ))}
        </Card>
      ) : null}

      <View style={{ marginTop: space.xl, gap: space.md }}>
        <Rule />
        {scans.map((s, i) => (
          <View key={s.id}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Portrait from ${formatDateTime(s.createdAt)}, ${AURA_COLORS[s.aura.primaryColorId].name}`}
              onPress={() => router.push({ pathname: '/portrait/[id]', params: { id: s.id } })}
              style={styles.row}
            >
              <View style={styles.thumbWrap}>
                {s.portraitUri ? (
                  <Image source={{ uri: s.portraitUri }} style={styles.thumb} contentFit="cover" />
                ) : (
                  <View style={[styles.thumb, { backgroundColor: AURA_COLORS[s.aura.primaryColorId].hex }]} />
                )}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="eyebrow" color={colors.bone50}>
                  No. {String(scans.length - i).padStart(3, '0')} · {formatDate(s.createdAt)}
                </Text>
                <Text variant="heading">{AURA_COLORS[s.aura.primaryColorId].name}</Text>
                <Text variant="mono" color={colors.bone70}>
                  {s.heart.bpm.toFixed(0)} bpm · variation {s.heart.rmssd.toFixed(0)} ms
                </Text>
              </View>
              <Text variant="label" color={colors.bone50}>→</Text>
            </Pressable>
            <Rule />
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  row: { flexDirection: 'row', gap: space.lg, alignItems: 'center', paddingVertical: space.lg },
  thumbWrap: { width: 48, height: 60, overflow: 'hidden', backgroundColor: colors.ink2 },
  thumb: { flex: 1 },
  practiceRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.hairline },
});
