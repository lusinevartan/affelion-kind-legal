import * as React from 'react';
import { Dimensions, ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Button, Text } from '../ui/components';
import { colors, space } from '../ui/theme';
import { useAppActions, useAppState } from '../features/store/AppStore';
import { AuraView } from '../render/fluid/AuraView';
import { PREVIEW_PARAMS } from '../features/scan/previewParams';

/**
 * Three short pages on the black stage, over one live preview: the hook, how it works, what it
 * is for. One statement each, a sentence or two under it, then the paywall. Camera and
 * microphone permissions are asked for when the first scan starts, not here.
 */
export const PAGES = [
  { n: '01', title: 'What color\nis your\nheartbeat?', body: 'One minute with your phone becomes a living color portrait. Every color comes from a real reading.' },
  { n: '02', title: 'Face. Fingertip. Voice.', body: 'Look at the front camera, rest a fingertip on the back camera, then say a few words. That is the whole minute, and it all stays on your phone.' },
  { n: '03', title: 'Breathe. Watch it shift.', body: 'Slow your breathing and your color moves with your heart rhythm. Nothing is predicted or diagnosed. Not a medical device.' },
];

export default function Onboarding() {
  const { completeOnboarding } = useAppActions();
  const { entitlement, canScan } = useAppState();
  const insets = useSafeAreaInsets();
  const [page, setPage] = React.useState(0);
  const width = Dimensions.get('window').width;
  const scrollRef = React.useRef<React.ComponentRef<typeof ScrollView>>(null);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const p = Math.round(e.nativeEvent.contentOffset.x / width);
    if (p !== page) setPage(p);
  };
  // A new person goes from here straight into their first scan, so the first thing they pay for
  // is a color they have already seen. Someone with Pro (a restore on a new phone) goes Home.
  const finish = () =>
    completeOnboarding().then(() => {
      if (entitlement.isPro) router.replace('/home');
      else if (canScan) router.replace('/scan');
      else router.replace({ pathname: '/paywall', params: { gate: '1' } });
    });
  const next = () => {
    if (page < PAGES.length - 1) {
      scrollRef.current?.scrollTo({ x: (page + 1) * width, animated: true });
      setPage(page + 1);
    } else void finish();
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <AuraView params={PREVIEW_PARAMS} mask={null} quality="low" style={StyleSheet.absoluteFill} />
      <View style={styles.shade} pointerEvents="none" />
      <View style={[styles.top, { paddingTop: insets.top + space.lg }]}>
        <Text variant="eyebrow" color={colors.stageFg}>
          Affelion Halo
        </Text>
        <Text variant="eyebrow" color={colors.stageFg70}>
          {PAGES[page]!.n} / 03
        </Text>
      </View>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + space.xl }]}>
        <ScrollView ref={scrollRef} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onScroll} style={{ marginHorizontal: -space.xl }}>
          {PAGES.map((p) => (
            <View key={p.n} style={{ width, paddingHorizontal: space.xl }}>
              <Text variant="hero" color={colors.stageFg} accessibilityRole="header" style={styles.statement}>
                {p.title}
              </Text>
              <Text variant="bodySmall" color={colors.stageFg70} style={{ marginTop: space.lg, maxWidth: 330 }}>
                {p.body}
              </Text>
            </View>
          ))}
        </ScrollView>
        <View style={styles.actions}>
          <Button label={page === PAGES.length - 1 ? 'Find my color' : 'Continue'} onPaper={false} onPress={next} block />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}>
            <View style={styles.dots}>
              {PAGES.map((_, i) => (
                <View key={i} style={[styles.dot, i === page && styles.dotOn]} />
              ))}
            </View>
            {page < PAGES.length - 1 ? <Button label="Skip" variant="ghost" onPaper={false} onPress={() => void finish()} /> : null}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.stage },
  // Keeps the statement legible wherever the fluid drifts.
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '62%', experimental_backgroundImage: 'linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0.82) 55%, #000 100%)' },
  statement: { fontSize: 56, lineHeight: 54, letterSpacing: -2.1, maxWidth: 340 },
  top: { position: 'absolute', left: space.xl, right: space.xl, top: 0, flexDirection: 'row', justifyContent: 'space-between' },
  bottom: { position: 'absolute', left: space.xl, right: space.xl, bottom: 0 },
  actions: { marginTop: space.xl, gap: space.sm },
  dots: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  dot: { width: 20, height: 1, backgroundColor: colors.stageHairline },
  dotOn: { backgroundColor: colors.stageFg },
});
