/**
 * Local reminders: the day-5 trial note and the optional daily check-in. No server; everything
 * is scheduled on the phone, and a reminder that cannot be scheduled never breaks the app.
 */
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  cancelScheduledNotificationAsync: jest.fn(async () => {}),
  SchedulableTriggerInputTypes: { DATE: 'date', DAILY: 'daily' },
}));
jest.mock('react-native', () => ({ Platform: { OS: 'ios' } }));

import * as Notifications from 'expo-notifications';
import { DAILY_REMINDER_ID, TRIAL_REMINDER_ID, setDailyReminder, syncTrialReminder, trialReminderAt, trialReminderContent } from '../src/services/reminders';

const mockN = Notifications as unknown as {
  getPermissionsAsync: jest.Mock;
  requestPermissionsAsync: jest.Mock;
  scheduleNotificationAsync: jest.Mock;
  cancelScheduledNotificationAsync: jest.Mock;
};
const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 26, 15);
const trial = { isPro: true, trial: true, expiresAt: NOW + 7 * DAY };

beforeEach(() => jest.clearAllMocks());

describe('trial reminder timing', () => {
  it('fires on day 5, two days before the free week ends', () => {
    expect(trialReminderAt(trial, NOW)).toBe(NOW + 5 * DAY);
  });

  it('is not set outside a trial, without an end date, or once day 5 has passed', () => {
    expect(trialReminderAt({ ...trial, trial: false }, NOW)).toBeNull();
    expect(trialReminderAt({ ...trial, isPro: false }, NOW)).toBeNull();
    expect(trialReminderAt({ ...trial, expiresAt: null }, NOW)).toBeNull();
    expect(trialReminderAt(trial, NOW + 6 * DAY)).toBeNull();
  });

  it('says plainly when the yearly plan begins and how to cancel', () => {
    const c = trialReminderContent(NOW + 7 * DAY);
    expect(c.title).toBe('Your free week ends in 2 days');
    expect(c.body).toMatch(/^Your Affelion Halo yearly plan begins .+ unless you cancel\. You can cancel in Settings\.$/);
  });
});

describe('scheduling', () => {
  it('schedules the trial reminder during a trial, replacing any earlier one', async () => {
    await syncTrialReminder(trial, NOW);
    expect(mockN.cancelScheduledNotificationAsync).toHaveBeenCalledWith(TRIAL_REMINDER_ID);
    expect(mockN.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({ identifier: TRIAL_REMINDER_ID, trigger: { type: 'date', date: new Date(NOW + 5 * DAY) } }));
  });

  it('cancels it once the person is no longer in a trial', async () => {
    await syncTrialReminder({ isPro: true, trial: false, expiresAt: NOW + 365 * DAY }, NOW);
    expect(mockN.cancelScheduledNotificationAsync).toHaveBeenCalledWith(TRIAL_REMINDER_ID);
    expect(mockN.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('never asks for permission on its own, and stays quiet when it is denied', async () => {
    mockN.getPermissionsAsync.mockResolvedValueOnce({ granted: false, canAskAgain: true });
    await syncTrialReminder(trial, NOW);
    expect(mockN.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(mockN.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('fails silently when scheduling throws', async () => {
    mockN.scheduleNotificationAsync.mockRejectedValueOnce(new Error('nope'));
    await expect(syncTrialReminder(trial, NOW)).resolves.toBeUndefined();
  });

  it('the daily reminder is a daily local note, and turning it off cancels it', async () => {
    expect(await setDailyReminder(true)).toBe(true);
    expect(mockN.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({ identifier: DAILY_REMINDER_ID, trigger: expect.objectContaining({ type: 'daily', minute: 0 }) }));
    jest.clearAllMocks();
    expect(await setDailyReminder(false)).toBe(false);
    expect(mockN.cancelScheduledNotificationAsync).toHaveBeenCalledWith(DAILY_REMINDER_ID);
    expect(mockN.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('the daily reminder stays off when notifications are refused', async () => {
    mockN.getPermissionsAsync.mockResolvedValueOnce({ granted: false, canAskAgain: true });
    mockN.requestPermissionsAsync.mockResolvedValueOnce({ granted: false, canAskAgain: false });
    expect(await setDailyReminder(true)).toBe(false);
    expect(mockN.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});
