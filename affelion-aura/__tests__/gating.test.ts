/**
 * Pro gating (launch/STATUS.md, M3): what the first free scan and Pro may do, how a store answer
 * becomes Pro or not, and that a store build never shows made-up prices.
 */
jest.mock('../src/services/storage', () => ({ getSetting: jest.fn(), setSetting: jest.fn() }));
jest.mock('react-native-purchases', () => ({ __esModule: true, default: {}, INTRO_ELIGIBILITY_STATUS: {}, LOG_LEVEL: {}, PURCHASES_ERROR_CODE: {} }));
import { FIRST_SCAN_FREE, FREE_SCANS_ENABLED, accessFor, accessFor as accessForPlan } from '../src/services/freeTier';
import { pricesStatusFor } from '../src/services/entitlements';
import { toEntitlement } from '../src/services/purchases/revenueCat';

const DAY = 24 * 3600 * 1000;
const NOW = Date.UTC(2026, 10, 20, 12);

// Only the fields toEntitlement reads.
const info = (active: Record<string, { productIdentifier: string; expirationDate: string | null }>) => ({ entitlements: { active } }) as never;

describe('access rules', () => {
  it('Pro can always scan and practice', () => {
    const a = accessFor({ isPro: true, lastFreeScanAt: NOW - DAY, freePracticeUsed: true }, NOW);
    expect(a.canScan).toBe(true);
    expect(a.canPractice).toBe(true);
  });

  it('without Pro, one first scan is allowed and nothing else', () => {
    expect(FIRST_SCAN_FREE).toBe(true);
    expect(FREE_SCANS_ENABLED).toBe(false);
    expect(accessFor({ isPro: false, lastFreeScanAt: null, freePracticeUsed: false }, NOW)).toMatchObject({ canScan: true, canPractice: false, freeScansLeft: 1, nextFreeScanAt: null });
  });

  it('once the first scan is used, scanning needs Pro, and it never comes back on its own', () => {
    for (const ago of [DAY, 7 * DAY, 30 * DAY, 365 * DAY]) {
      expect(accessFor({ isPro: false, lastFreeScanAt: NOW - ago, freePracticeUsed: false }, NOW)).toMatchObject({ canScan: false, canPractice: false, freeScansLeft: 0, nextFreeScanAt: null });
    }
  });

  it('with the first free scan switched off, nothing is free', () => {
    expect(accessForPlan({ isPro: false, lastFreeScanAt: null, freePracticeUsed: false }, NOW, false, false)).toMatchObject({ canScan: false, canPractice: false, freeScansLeft: 0 });
  });

  it('with free scans switched back on, the free plan gets one scan a week and one practice', () => {
    const accessFor = (p: Parameters<typeof accessForPlan>[0], now: number) => accessForPlan(p, now, true);
    expect(accessFor({ isPro: false, lastFreeScanAt: null, freePracticeUsed: false }, NOW)).toMatchObject({ canScan: true, canPractice: true, freeScansLeft: 1 });
    expect(accessFor({ isPro: false, lastFreeScanAt: NOW - DAY, freePracticeUsed: true }, NOW)).toMatchObject({ canScan: false, canPractice: false, freeScansLeft: 0, nextFreeScanAt: NOW + 6 * DAY });
    expect(accessFor({ isPro: false, lastFreeScanAt: NOW - 7 * DAY, freePracticeUsed: true }, NOW).canScan).toBe(true);
  });
});

describe('store answer to Pro', () => {
  it('an active "halo_pro" entitlement unlocks Pro with its plan and end date', () => {
    const e = toEntitlement(info({ halo_pro: { productIdentifier: 'com.affelion.aura.pro.annual', expirationDate: '2027-11-20T12:00:00Z' } }));
    expect(e).toEqual({ isPro: true, plan: 'annual', expiresAt: Date.parse('2027-11-20T12:00:00Z'), source: 'store' });
  });

  it('a lifetime purchase never expires', () => {
    expect(toEntitlement(info({ halo_pro: { productIdentifier: 'com.affelion.aura.pro.lifetime', expirationDate: null } }))).toMatchObject({ isPro: true, plan: 'lifetime', expiresAt: null });
  });

  it('no active entitlement, or an expired or canceled one, locks Pro', () => {
    // The store drops an expired subscription from the active list.
    expect(toEntitlement(info({})).isPro).toBe(false);
    expect(toEntitlement(info({ other: { productIdentifier: 'x', expirationDate: null } })).isPro).toBe(false);
  });

  it('a Pro period that has ended is remembered as lapsed, so History stays open', () => {
    const ended = { entitlements: { active: {}, all: { halo_pro: { productIdentifier: 'com.affelion.aura.pro.monthly', expirationDate: '2026-01-01T00:00:00Z' } } } };
    expect(toEntitlement(ended as never)).toMatchObject({ isPro: false, lapsed: true });
    expect(toEntitlement({ entitlements: { active: {}, all: {} } } as never).lapsed).toBeUndefined();
  });
});

describe('prices', () => {
  it('a store build with no prices from the store asks to try again', () => {
    expect(pricesStatusFor(true, {})).toBe('unavailable');
    expect(pricesStatusFor(true, { annual: { price: '$69.99', perMonth: '$5.83' } })).toBe('ready');
  });

  it('a simulated build uses the listed prices', () => {
    expect(pricesStatusFor(false, {})).toBe('ready');
  });
});
