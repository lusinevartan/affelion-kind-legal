/**
 * The paywall (launch/STATUS.md, M4 and M5): everything Apple's guideline 3.1.2 asks to be
 * visible, closing returns to the portrait, Restore Purchases goes through the store, and a
 * store build never shows prices the store did not send.
 */
import * as React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const mockRouter = { back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: jest.fn(() => true) };
let mockParams: Record<string, string> = { from: 'scan_1' };
jest.mock('expo-router', () => ({ get router() { return mockRouter; }, useLocalSearchParams: () => mockParams, Stack: { Screen: () => null } }));
jest.mock('../src/services/storage', () => ({ getSetting: jest.fn(), setSetting: jest.fn() }));
const mockReminders = { notificationsAllowed: jest.fn(async () => false), askForNotifications: jest.fn(async () => true), syncTrialReminder: jest.fn(async (_e: never) => {}) };
jest.mock('../src/services/reminders', () => ({
  notificationsAllowed: () => mockReminders.notificationsAllowed(),
  askForNotifications: () => mockReminders.askForNotifications(),
  syncTrialReminder: (e: unknown) => mockReminders.syncTrialReminder(e as never),
}));
jest.mock('../src/services/links', () => ({ PRIVACY_URL: 'https://example.com/privacy', TERMS_URL: 'https://example.com/terms', openLink: jest.fn() }));
jest.mock('../src/services/entitlements', () => ({
  ...jest.requireActual('../src/services/entitlements'),
  purchasesAreSimulated: () => false,
  purchasesAvailable: () => true,
}));

const mockActions = { purchase: jest.fn(), restore: jest.fn(async () => ({ isPro: true, plan: 'annual', expiresAt: null, source: 'store' })), manageSubscriptions: jest.fn(), refreshPrices: jest.fn() };
let mockAppState: Record<string, unknown>;
jest.mock('../src/features/store/AppStore', () => ({ useAppState: () => mockAppState, useAppActions: () => mockActions }));

import Paywall, { BENEFITS, TRIAL_TIMELINE, gateHeadline } from '../src/app/paywall';
import { openLink } from '../src/services/links';

const NOT_PRO = { isPro: false, plan: null, expiresAt: null, source: 'none' };
const storePrices = {
  annual: { price: '$69.99', perMonth: '$5.83', trial: { count: 7, unit: 'day' } },
  monthly: { price: '$12.99', perMonth: null, trial: null },
};
const show = () =>
  render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } }}>
      <Paywall />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockRouter.canGoBack.mockReturnValue(true);
  mockParams = { from: 'scan_1' };
  mockAppState = { entitlement: NOT_PRO, prices: storePrices, pricesStatus: 'ready' };
});

describe('paywall content', () => {
  it('shows each plan with the store price and billing period', async () => {
    await show();
    expect(screen.getByText('$69.99')).toBeTruthy();
    expect(screen.getByText('$5.83 / month')).toBeTruthy();
    expect(screen.getByText('$12.99')).toBeTruthy();
    expect(screen.getByText('per month')).toBeTruthy();
  });

  it('states the trial terms and renewal terms in readable text', async () => {
    await show();
    expect(screen.getByText('7 days free, then $69.99 per year.')).toBeTruthy();
    expect(screen.getByText(/when the free trial ends unless you cancel at least 24 hours before\. Renews automatically\. Cancel anytime in Settings\./)).toBeTruthy();
    expect(screen.getByText('Start my free week')).toBeTruthy();
  });

  it('lists what Pro includes', async () => {
    await show();
    for (const b of BENEFITS) expect(screen.getByText(b)).toBeTruthy();
  });

  it('shows Restore Purchases, Terms of Use and Privacy Policy, and the links open', async () => {
    await show();
    expect(screen.getByText('Restore Purchases')).toBeTruthy();
    await fireEvent.press(screen.getByText('Terms of Use'));
    await fireEvent.press(screen.getByText('Privacy Policy'));
    expect(openLink).toHaveBeenCalledWith('https://example.com/terms');
    expect(openLink).toHaveBeenCalledWith('https://example.com/privacy');
  });

  it('hides the one-time purchase until asked', async () => {
    await show();
    expect(screen.queryByText('Lifetime')).toBeNull();
    expect(screen.getByText('Prefer to pay once?')).toBeTruthy();
  });
});

describe('guideline 3.1.2 disclosures', () => {
  it('without a trial: annual says how often it bills, monthly shows its period, renewal terms say it renews automatically', async () => {
    mockAppState = { entitlement: NOT_PRO, prices: { annual: { price: '$69.99', perMonth: '$5.83', trial: null }, monthly: { price: '$12.99', perMonth: null, trial: null } }, pricesStatus: 'ready' };
    await show();
    expect(screen.getByText('Billed once a year. Cancel anytime.')).toBeTruthy();
    expect(screen.getByText('per month')).toBeTruthy();
    expect(screen.getByText(/Renews automatically unless you cancel at least 24 hours before the period ends\. Cancel anytime in Settings\./)).toBeTruthy();
    expect(screen.getByText('Continue')).toBeTruthy();
  });

  it('the one-time purchase shows its price, that it is one time, and that it never renews', async () => {
    mockAppState = { entitlement: NOT_PRO, prices: { ...storePrices, lifetime: { price: '$199.00', perMonth: null, trial: null } }, pricesStatus: 'ready' };
    await show();
    await fireEvent.press(screen.getByText('Prefer to pay once?'));
    expect(screen.getByText('$199.00')).toBeTruthy();
    expect(screen.getByText('one time')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(/^Lifetime,/));
    expect(screen.getByText(/One payment to your Apple ID\. It never renews\./)).toBeTruthy();
  });
});

describe('closing', () => {
  it('"Not now" goes back to the portrait it opened from', async () => {
    await show();
    await fireEvent.press(screen.getByLabelText('Not now, close'));
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('with nothing to go back to, "Not now" opens that portrait', async () => {
    mockRouter.canGoBack.mockReturnValue(false);
    await show();
    await fireEvent.press(screen.getByLabelText('Not now, close'));
    expect(mockRouter.replace).toHaveBeenCalledWith({ pathname: '/portrait/[id]', params: { id: 'scan_1' } });
  });
});

describe('restore', () => {
  it('Restore Purchases asks the store', async () => {
    await show();
    await fireEvent.press(screen.getByText('Restore Purchases'));
    expect(mockActions.restore).toHaveBeenCalledTimes(1);
  });
});

describe('prices that did not load', () => {
  it('shows a friendly retry and no made-up prices', async () => {
    mockAppState = { entitlement: NOT_PRO, prices: {}, pricesStatus: 'unavailable' };
    await show();
    expect(screen.getByText('We could not load prices.')).toBeTruthy();
    expect(screen.queryByText('$69.99')).toBeNull();
    await fireEvent.press(screen.getByText('Try again'));
    expect(mockActions.refreshPrices).toHaveBeenCalledTimes(1);
  });
});

describe('the free week', () => {
  it('after the first portrait, leads with the free week and can be closed', async () => {
    await show();
    expect(screen.getByText('Start your free\u00A0week.')).toBeTruthy();
    expect(screen.getByLabelText('Not now, close')).toBeTruthy();
  });

  it('shows the day-by-day timeline for the yearly plan', async () => {
    await show();
    expect(TRIAL_TIMELINE.map((s) => `${s.when}: ${s.what}`)).toEqual(['Today: Start your free week', 'Day 5: Reminder', 'Day 7: Yearly plan begins unless you cancel']);
    for (const step of TRIAL_TIMELINE) {
      expect(screen.getByText(step.when)).toBeTruthy();
      expect(screen.getByText(step.what)).toBeTruthy();
    }
    // The prices, renewal terms and links stay.
    expect(screen.getByText('$69.99')).toBeTruthy();
    expect(screen.getByText(/Renews automatically/)).toBeTruthy();
    expect(screen.getByText('Restore Purchases')).toBeTruthy();
    expect(screen.getByText('Terms of Use')).toBeTruthy();
    expect(screen.getByText('Privacy Policy')).toBeTruthy();
  });

  it('hides the timeline when monthly is chosen, since monthly has no trial', async () => {
    await show();
    await fireEvent.press(screen.getByLabelText(/^Monthly/));
    expect(screen.queryByText('Day 5')).toBeNull();
  });

  it('hides the timeline when the store offers no free week', async () => {
    mockAppState = { entitlement: NOT_PRO, prices: { annual: { price: '$69.99', perMonth: '$5.83', trial: null }, monthly: storePrices.monthly }, pricesStatus: 'ready' };
    await show();
    expect(screen.queryByText('Day 5')).toBeNull();
  });

  it('after a trial starts, offers the day-5 reminder before any system prompt', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const trialEnt = { isPro: true, plan: 'annual', expiresAt: Date.now() + 7 * 86_400_000, source: 'store', trial: true };
    mockActions.purchase.mockResolvedValueOnce(trialEnt);
    await show();
    await fireEvent.press(screen.getByText('Start my free week'));
    await act(async () => {});
    expect(mockReminders.askForNotifications).not.toHaveBeenCalled();
    const [title, , buttons] = alert.mock.calls.find(([t]) => t === 'Want a reminder?')!;
    expect(title).toBe('Want a reminder?');
    await act(async () => (buttons as { text: string; onPress?: () => void }[]).find((b) => b.text === 'Remind me')!.onPress!());
    expect(mockReminders.askForNotifications).toHaveBeenCalledTimes(1);
    expect(mockReminders.syncTrialReminder).toHaveBeenCalledWith(trialEnt);
    alert.mockRestore();
  });

  it('does not ask about reminders after a purchase without a trial', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockActions.purchase.mockResolvedValueOnce({ isPro: true, plan: 'monthly', expiresAt: null, source: 'store' });
    await show();
    await fireEvent.press(screen.getByText('Start my free week'));
    await act(async () => {});
    expect(alert.mock.calls.some(([t]) => t === 'Want a reminder?')).toBe(false);
    alert.mockRestore();
  });
});

describe('paywall with no way out (first scan used, no portraits, no Pro)', () => {
  beforeEach(() => {
    mockParams = { gate: '1' };
  });

  it('has no way to close it, and says what the free week costs and how to cancel', async () => {
    await show();
    expect(screen.queryByLabelText('Not now, close')).toBeNull();
    expect(screen.getByText('Start your free\u00A0week.')).toBeTruthy();
    expect(screen.getByText('Cancel in Settings at least a day before and you pay nothing.')).toBeTruthy();
    expect(screen.getByText('7 days free, then $69.99 per year.')).toBeTruthy();
    expect(screen.getByText('Restore Purchases')).toBeTruthy();
  });

  it('goes Home after a purchase', async () => {
    mockActions.purchase.mockResolvedValueOnce({ isPro: true, plan: 'annual', expiresAt: null, source: 'store' });
    await show();
    await fireEvent.press(screen.getByText('Start my free week'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/home');
  });

  it('goes Home after a successful restore', async () => {
    await show();
    await fireEvent.press(screen.getByText('Restore Purchases'));
    expect(mockActions.restore).toHaveBeenCalledTimes(1);
    expect(mockRouter.replace).toHaveBeenCalledWith('/home');
  });

  it('without a free trial in the store, promises none', async () => {
    mockAppState = { entitlement: NOT_PRO, prices: { annual: { price: '$69.99', perMonth: '$5.83', trial: null }, monthly: storePrices.monthly }, pricesStatus: 'ready' };
    await show();
    expect(screen.getByText('Find your\u00A0color.')).toBeTruthy();
    expect(screen.queryByText(/free week/)).toBeNull();
    expect(screen.queryByText(/you pay nothing/)).toBeNull();
  });

  it('names other trial lengths plainly', () => {
    expect(gateHeadline({ count: 1, unit: 'week' })).toBe('Start your free week.');
    expect(gateHeadline({ count: 3, unit: 'day' })).toBe('Try it free for 3 days.');
    expect(gateHeadline(null)).toBe('Find your color.');
  });
});
