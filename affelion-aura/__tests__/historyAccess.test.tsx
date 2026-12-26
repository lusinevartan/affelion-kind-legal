/**
 * History: Pro sees everything. A lapsed subscriber can still look back at their portraits, with
 * trends and practice sessions locked. Someone who never had Pro is sent to the paywall.
 */
import * as React from 'react';
import { render as rtlRender, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const mockRouter = { back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock('expo-router', () => ({ get router() { return mockRouter; } }));
jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn(async () => {}) }));
jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('../src/features/history/Sparkline', () => ({ Sparkline: () => null }));
let mockAppState: Record<string, unknown> = {};
jest.mock('../src/features/store/AppStore', () => ({ useAppState: () => mockAppState }));

import History from '../src/app/history';
import { mapBiometricsToAura } from '../src/core/color/mapping';

const heart = { bpm: 72, rmssd: 50, sdnn: 55, pnn50: 20, beatCount: 40, quality: 0.9, durationSec: 40 };
const scan = (i: number) => ({ id: `s${i}`, createdAt: Date.UTC(2026, 11, 20 + i), heart, voice: null, aura: mapBiometricsToAura({ heart, voice: null }), portraitUri: null, stillUri: null });
const practice = { id: 'p1', createdAt: Date.UTC(2026, 11, 22), durationSec: 180, breathsPerMinute: 6, before: { bpm: 70, rmssd: 40, coherence: 0.3 }, after: { bpm: 66, rmssd: 48, coherence: 0.6 }, highCoherenceSec: 60 };
const FREE = { isPro: false, plan: null, expiresAt: null, source: 'none' };
const PRO = { isPro: true, plan: 'annual', expiresAt: null, source: 'store' };

const render = (ui: React.ReactElement) =>
  rtlRender(<SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } }}>{ui}</SafeAreaProvider>);

beforeEach(() => jest.clearAllMocks());

it('a lapsed subscriber sees their portraits, with trends and practice locked', async () => {
  mockAppState = { scans: [scan(2), scan(1)], practices: [practice], entitlement: FREE, everPro: true };
  await render(<History />);
  expect(mockRouter.replace).not.toHaveBeenCalled();
  expect(screen.getByText(/^No\. 002 · /)).toBeTruthy();
  expect(screen.getByText(/^No\. 001 · /)).toBeTruthy();
  expect(screen.getByText('Trends are part of Pro')).toBeTruthy();
  expect(screen.queryByText('Practice sessions')).toBeNull();
  expect(screen.queryByText('HEART RATE · BPM')).toBeNull();
});

it('someone who never had Pro is sent to the paywall', async () => {
  mockAppState = { scans: [scan(1)], practices: [], entitlement: FREE, everPro: false };
  await render(<History />);
  expect(mockRouter.replace).toHaveBeenCalledWith('/paywall');
  expect(screen.queryByText('History')).toBeNull();
});

it('Pro sees trends and practice sessions', async () => {
  mockAppState = { scans: [scan(2), scan(1)], practices: [practice], entitlement: PRO, everPro: true };
  await render(<History />);
  expect(screen.getByText('HEART RATE · BPM')).toBeTruthy();
  expect(screen.getByText('Practice sessions')).toBeTruthy();
});
