import { baselineProgress, scanInsight } from '../src/core/insight/baseline';
import { mapBiometricsToAura } from '../src/core/color/mapping';

const heart = { bpm: 72, rmssd: 50, sdnn: 55, pnn50: 20, beatCount: 40, quality: 0.9, durationSec: 40 };
const scan = (i: number) => ({ id: `s${i}`, createdAt: Date.UTC(2026, 11, 20 + i), heart, voice: null, aura: mapBiometricsToAura({ heart, voice: null }), portraitUri: null, stillUri: null });

describe('progress toward your usual numbers', () => {
  it('counts up to three scans in plain words', () => {
    expect(baselineProgress(1).line).toBe('1 of 3 scans to unlock your usual numbers');
    expect(baselineProgress(2).line).toBe('2 of 3 scans to unlock your usual numbers');
    expect(baselineProgress(0)).toMatchObject({ done: 0, needed: 3, ready: false });
  });

  it('after three scans the usual numbers are set, and the next scan is compared with them', () => {
    expect(baselineProgress(3)).toMatchObject({ done: 3, ready: true, line: 'Your usual numbers are set. Your next scan is compared with them.' });
    const three = [scan(3), scan(2), scan(1)];
    expect(scanInsight(three[0]!, three).baseline).toBeNull();
    const four = [scan(4), ...three];
    expect(scanInsight(four[0]!, four).baseline).not.toBeNull();
  });

  it('the portrait sentence agrees with Home about how many scans are left', () => {
    const one = [scan(1)];
    expect(scanInsight(one[0]!, one).sentence).toBe('Your usual numbers are set after 2 more scans.');
  });
});
