/**
 * Access rules. A new person gets one scan before Pro, so the first thing they pay for is a
 * color they have already seen. Everything after that portrait is Pro: the full breakdown,
 * history and trends, practice, Sasha, saving and sharing, and every later scan. The old
 * weekly free scan is kept behind FREE_SCANS_ENABLED so it can be switched back on without new
 * code. Pure functions, no storage, so they are easy to test. Storage lives in entitlements.ts.
 */

/** On: one scan before Pro, once per install, never again after it is used. */
export const FIRST_SCAN_FREE = true;

/** Off: no weekly free scan. On brings back one free scan every seven days and one practice. */
export const FREE_SCANS_ENABLED = false;

/** Free scans come back once a week. */
export const FREE_SCAN_INTERVAL_MS = 7 * 24 * 3600 * 1000;

/** The next moment a free scan is available, or null when one is available now. */
export function nextFreeScanAt(lastFreeScanAt: number | null, now: number): number | null {
  if (lastFreeScanAt === null) return null;
  const next = lastFreeScanAt + FREE_SCAN_INTERVAL_MS;
  return now >= next ? null : next;
}

/** Plain status line for the free plan: "Your free scan is ready" or "Next free scan Tuesday". */
export function freeScanStatus(next: number | null, now: number): string {
  if (next === null) return 'Your free scan is ready';
  // Count calendar days in the person's own time zone, so "tomorrow" means tomorrow.
  const startOf = (t: number) => {
    const d = new Date(t);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  };
  const days = Math.round((startOf(next) - startOf(now)) / (24 * 3600 * 1000));
  if (days <= 0) return 'Next free scan later today';
  if (days === 1) return 'Next free scan tomorrow';
  const day = new Date(next).toLocaleDateString('en-US', { weekday: 'long' });
  return `Next free scan ${day}`;
}

export interface Access {
  canScan: boolean;
  canPractice: boolean;
  freeScansLeft: number;
  nextFreeScanAt: number | null;
}

/**
 * What a person may do right now. Pro opens everything. Without Pro: the first scan, if it has
 * not been used (`lastFreeScanAt` is null), and nothing else. With the weekly free scan switched
 * on, the old free plan applies instead. Every Pro gate in the app reads from this or from
 * `isPro` directly.
 */
export function accessFor(
  p: { isPro: boolean; lastFreeScanAt: number | null; freePracticeUsed: boolean },
  now: number,
  freeScans: boolean = FREE_SCANS_ENABLED,
  firstScanFree: boolean = FIRST_SCAN_FREE,
): Access {
  if (!freeScans) {
    const first = !p.isPro && firstScanFree && p.lastFreeScanAt === null;
    return { canScan: p.isPro || first, canPractice: p.isPro, freeScansLeft: first ? 1 : 0, nextFreeScanAt: null };
  }
  const next = nextFreeScanAt(p.lastFreeScanAt, now);
  const freeScansLeft = next === null ? 1 : 0;
  return {
    canScan: p.isPro || freeScansLeft > 0,
    canPractice: p.isPro || !p.freePracticeUsed,
    freeScansLeft,
    nextFreeScanAt: next,
  };
}

export function freeScansRemaining(lastFreeScanAt: number | null, now: number): number {
  return nextFreeScanAt(lastFreeScanAt, now) === null ? 1 : 0;
}
