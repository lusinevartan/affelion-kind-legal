import * as React from 'react';
import { DISCLAIMER, PULSE_NOTE } from '../../core/disclaimer';
import { Dimensions, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { Button, Figure, Rule, Text } from '../../ui/components';
import { colors, space, TAP_TARGET } from '../../ui/theme';
import { useAppActions, useAppState } from '../../features/store/AppStore';
import { getCachedMask } from '../../features/scan/sessionCache';
import { AuraView } from '../../render/fluid/AuraView';
import { AURA_COLORS } from '../../core/color/palette';
import type { AuraRegion } from '../../core/types';
import { usePolaroidExport } from '../../features/portrait/usePolaroidExport';
import { formatDate } from '../../ui/format';

/**
 * The portrait. A black stage edge to edge with the developed picture, then a gray sheet that
 * names the color in one large word, gives the three readings and one action. Two numbered
 * markers on the stage open knowledge-base explanations. A new person's first scan is free,
 * so this is where Pro is first offered: once on its own, two seconds after that first portrait
 * appears, and after that whenever they reach for something Pro (the full breakdown, saving or
 * sharing). "Not now" always comes back here.
 */
export default function PortraitScreen() {
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const { scans, entitlement } = useAppState();
  const { refreshScans } = useAppActions();
  const insets = useSafeAreaInsets();
  const record = scans.find((s) => s.id === id) ?? null;
  const plateNo = record ? String(scans.length - scans.indexOf(record)).padStart(3, '0') : '000';
  const mask = React.useMemo(() => (id ? getCachedMask(id) : null), [id]);
  const [region, setRegion] = React.useState<AuraRegion | null>(null);
  // Pro keeps the sharper export and a clean save to Photos. The story card always carries the
  // app name (StoryCard), whoever shares it.
  const exportOpts = React.useMemo(() => ({ clean: entitlement.isPro, exportWidth: entitlement.isPro ? 720 : 480, onSaved: refreshScans }), [entitlement.isPro, refreshScans]);
  const { auraRef, busy, run: exportPortrait, exportCard } = usePolaroidExport(record, exportOpts);

  // The first portrait gets two seconds on its own, then Pro is offered once. "Not now" returns here.
  const offered = React.useRef(false);
  const firstFresh = fresh === '1' && !entitlement.isPro && scans.length === 1 && !!record;
  React.useEffect(() => {
    if (!firstFresh || offered.current) return;
    const t = setTimeout(() => {
      offered.current = true;
      router.push({ pathname: '/paywall', params: { from: id } });
    }, 2000);
    return () => clearTimeout(t);
  }, [firstFresh, id]);

  // The reveal: four soft taps at the person's own pulse, once, when the portrait first appears.
  const bpm = record?.heart.bpm ?? 0;
  React.useEffect(() => {
    if (fresh !== '1' || !(bpm >= 40 && bpm <= 140)) return;
    const gap = 60000 / bpm;
    const timers = [0, 1, 2, 3].map((i) => setTimeout(() => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}), 400 + i * gap));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh, id]);

  const width = Dimensions.get('window').width;
  const plateH = Math.round(Math.min(width * 1.25, Dimensions.get('window').height * 0.62));

  if (!record) {
    return (
      <View style={[styles.root, { paddingTop: insets.top + space.xl, paddingHorizontal: space.xl }]}>
        <Text variant="title" color={colors.inkText}>
          Portrait not found
        </Text>
        <Button label="Home" variant="secondary" onPaper onPress={() => router.replace('/home')} style={{ marginTop: space.xl }} />
      </View>
    );
  }

  const { heart, voice, aura } = record;
  const regions = aura.regions.slice(0, 2);
  const offerPro = () => router.push({ pathname: '/paywall', params: { from: record.id } });
  const openFull = () => {
    if (entitlement.isPro) router.push({ pathname: '/report/[id]', params: { id: record.id } });
    else offerPro();
  };
  // Saving and sharing are Pro.
  const exportOr = (kind: 'save' | 'story') => (entitlement.isPro ? void exportPortrait(kind) : offerPro());

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + space.xxl }}>
        <View style={[styles.plate, { width, height: plateH }]}>
          <AuraView ref={auraRef} params={aura} mask={mask} stillUri={record.stillUri} style={StyleSheet.absoluteFill} />
          <View style={styles.scrimTop} pointerEvents="none" />
          <View style={[styles.top, { paddingTop: insets.top + space.md }]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Home" hitSlop={16} style={TAP_TARGET} onPress={() => router.replace('/home')}>
              <Text variant="eyebrow" color={colors.stageFg}>
                ← Home
              </Text>
            </Pressable>
            <Text variant="eyebrow" color={colors.stageFg}>
              No. {plateNo} · {formatDate(record.createdAt)}
            </Text>
          </View>
          {regions.map((r, i) => (
            <Pressable
              key={r.id}
              accessibilityRole="button"
              accessibilityLabel={`${AURA_COLORS[r.colorId].name} region, tap to explain`}
              accessibilityState={{ selected: region?.id === r.id }}
              onPress={() => setRegion(region?.id === r.id ? null : r)}
              style={[styles.marker, r.id === 'core' ? styles.markerCore : styles.markerHalo]}
            >
              <View style={[styles.markerDot, region?.id === r.id && styles.markerDotOn]}>
                <Text variant="caption" color={region?.id === r.id ? colors.stage : colors.stageFg}>
                  {i + 1}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>

        <View style={styles.sheet}>
        <Text variant="hero" accessibilityRole="header">
          {AURA_COLORS[aura.primaryColorId].name}
        </Text>
        <Text variant="body" color={colors.fg70} style={{ marginTop: space.md }}>
          {aura.summary}
        </Text>

        <Rule onPaper style={{ marginTop: space.xl }} />
        <View style={styles.figures}>
          <Figure label="Pulse, approx." value={Math.round(heart.bpm).toString()} unit="bpm" />
          <Figure label="Variation" value={Math.round(heart.rmssd).toString()} unit="ms" />
          <Figure label="Voice" value={voice && voice.quality > 0.2 ? `${Math.round(voice.variance * 100)}` : '—'} unit={voice && voice.quality > 0.2 ? '% moved' : undefined} onPaper />
        </View>
        <Rule onPaper />

        {region ? (
          <View style={styles.explain} accessibilityLiveRegion="polite">
            <Text variant="eyebrow" color={colors.inkText50}>
              {regions.findIndex((r) => r.id === region.id) + 1} · {AURA_COLORS[region.colorId].name}
            </Text>
            <Text variant="body" color={colors.inkText} style={{ marginTop: space.sm }}>
              {region.explanation}
            </Text>
          </View>
        ) : (
          <Text variant="caption" color={colors.inkText50} style={{ marginTop: space.md }}>
            Tap a number on the portrait to see which reading made that color.
          </Text>
        )}

        <View style={{ marginTop: space.xl, gap: space.md }}>
          <Button label={entitlement.isPro ? 'Full breakdown' : 'See the full breakdown'} onPress={openFull} block />
          <View style={styles.links}>
            <Button label="Save" variant="ghost" onPaper onPress={() => exportOr('save')} loading={busy === 'save'} />
            <Button label="Share my color" variant="ghost" onPaper onPress={() => exportOr('story')} loading={busy === 'story'} />
          </View>
          <Text variant="caption" color={colors.inkText50}>
            {DISCLAIMER} {PULSE_NOTE}
          </Text>
        </View>
        </View>
      </ScrollView>
      {exportCard}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ground },
  plate: { backgroundColor: colors.stage, overflow: 'hidden' },
  // Labels sit on the picture; these keep them readable over even the brightest aura.
  scrimTop: { position: 'absolute', left: 0, right: 0, top: 0, height: 120, experimental_backgroundImage: 'linear-gradient(to bottom, rgba(0,0,0,0.6), rgba(0,0,0,0))' },
  scrimBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 90, experimental_backgroundImage: 'linear-gradient(to top, rgba(0,0,0,0.6), rgba(0,0,0,0))' },
  top: { position: 'absolute', left: space.xl, right: space.xl, top: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sheet: { paddingHorizontal: space.xl, paddingTop: space.xl },
  marker: { position: 'absolute', width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  markerCore: { left: '50%', top: '66%', marginLeft: -24 },
  markerHalo: { right: '9%', top: '24%' },
  markerDot: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderColor: colors.stageFg, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
  markerDotOn: { backgroundColor: colors.stageFg },
  figures: { flexDirection: 'row', justifyContent: 'space-between' },
  explain: { marginTop: space.lg },
  links: { flexDirection: 'row', gap: space.xl },
});
