/** Every shared story card says where it came from, for Pro and everyone else. */
import * as React from 'react';
import { render, screen } from '@testing-library/react-native';
jest.mock('expo-image', () => ({ Image: () => null }));
import { StoryCard } from '../src/render/polaroid/StoryCard';

it('always shows "Affelion Halo" and never "Halo" alone', async () => {
  await render(<StoryCard width={360} colorName="Magenta" colorHex="#D63AAF" meaning="A mix of feeling and creativity" date="Dec 26, 2026" />);
  expect(screen.getByText('Affelion Halo')).toBeTruthy();
  expect(screen.queryByText(/^My Halo/)).toBeNull();
  expect(screen.getByText('My color today')).toBeTruthy();
});
