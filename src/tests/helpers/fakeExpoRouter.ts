import { useEffect } from 'react';
import type { EffectCallback } from 'react';

// A stand-in for the parts of expo-router the screens use, so a screen renders on its own.
// Tests swap it in with:
//
//     jest.mock('expo-router', () =>
//         jest.requireActual<typeof FakeExpoRouter>('~/tests/helpers/fakeExpoRouter'),
//     );
//
// and set the screen's params with `jest.mocked(useLocalSearchParams).mockReturnValue(...)`.

export const router = { push: jest.fn(), back: jest.fn() };

export const useLocalSearchParams = jest.fn();

/** The screen is always in focus: the effect runs once it has rendered. */
export const useFocusEffect = (effect: EffectCallback): void => {
    useEffect(() => effect(), [effect]);
};
