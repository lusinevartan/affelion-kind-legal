import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { Entitlement } from './entitlements';

/**
 * Local reminders only: scheduled on the phone, delivered by the phone, no push server. Two
 * kinds, both optional:
 *   - a trial reminder two days before the free week ends (day 5 of 7), so nobody is charged by
 *     surprise;
 *   - a daily check-in reminder the person turns on in Settings (off by default).
 * Every call fails quietly: a reminder that cannot be scheduled must never block the app.
 */

export const TRIAL_REMINDER_ID = 'halo-trial-reminder';
export const DAILY_REMINDER_ID = 'halo-daily-reminder';
/** The trial reminder fires this long before the trial ends. */
export const TRIAL_REMINDER_LEAD_MS = 2 * 24 * 3600 * 1000;
/** Daily reminder time, local. */
export const DAILY_REMINDER_HOUR = 9;

const supported = Platform.OS === 'ios' || Platform.OS === 'android';

/** When the trial reminder should fire, or null when it should not be scheduled at all. */
export function trialReminderAt(entitlement: Pick<Entitlement, 'isPro' | 'trial' | 'expiresAt'>, now: number): number | null {
  if (!entitlement.isPro || !entitlement.trial || entitlement.expiresAt === null) return null;
  const at = entitlement.expiresAt - TRIAL_REMINDER_LEAD_MS;
  return at > now ? at : null;
}

/** The trial reminder's words, with the date the yearly plan begins. */
export function trialReminderContent(expiresAt: number): { title: string; body: string } {
  const day = new Date(expiresAt).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  return {
    title: 'Your free week ends in 2 days',
    body: `Your Affelion Halo yearly plan begins ${day} unless you cancel. You can cancel in Settings.`,
  };
}

export const DAILY_REMINDER_CONTENT = { title: 'Affelion Halo', body: 'Your one-minute check-in is ready when you are.' };

export async function notificationsAllowed(): Promise<boolean> {
  if (!supported) return false;
  try {
    const p = await Notifications.getPermissionsAsync();
    return p.granted;
  } catch {
    return false;
  }
}

/** Shows the system prompt if the person has not been asked yet. Never throws. */
export async function askForNotifications(): Promise<boolean> {
  if (!supported) return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

/**
 * Keeps the trial reminder in step with the subscription: scheduled while the person is in a free
 * trial (and has allowed notifications), canceled as soon as they are not. Safe to call often.
 */
export async function syncTrialReminder(entitlement: Pick<Entitlement, 'isPro' | 'trial' | 'expiresAt'>, now: number = Date.now()): Promise<void> {
  if (!supported) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(TRIAL_REMINDER_ID);
    const at = trialReminderAt(entitlement, now);
    if (at === null || entitlement.expiresAt === null || !(await notificationsAllowed())) return;
    await Notifications.scheduleNotificationAsync({
      identifier: TRIAL_REMINDER_ID,
      content: trialReminderContent(entitlement.expiresAt),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at) },
    });
  } catch {
    // Quiet by design.
  }
}

/** Turns the daily reminder on or off. Returns whether it is on afterwards. */
export async function setDailyReminder(on: boolean): Promise<boolean> {
  if (!supported) return false;
  try {
    await Notifications.cancelScheduledNotificationAsync(DAILY_REMINDER_ID);
    if (!on) return false;
    if (!(await askForNotifications())) return false;
    await Notifications.scheduleNotificationAsync({
      identifier: DAILY_REMINDER_ID,
      content: DAILY_REMINDER_CONTENT,
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: DAILY_REMINDER_HOUR, minute: 0 },
    });
    return true;
  } catch {
    return false;
  }
}
