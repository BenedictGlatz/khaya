import React from 'react';
import { Text } from 'react-native';
import type * as ReactNative from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { tapFeedback } from '@core/haptics';
import { ThemeProvider } from '@theme/ThemeContext';
import LickHost from './LickHost';
import { endLick, onPageFrame, startLick } from './lickStore';
import type { PageFrame } from './lickStore';
import { SHOW } from './suction';

jest.mock('@core/haptics', () => ({ tapFeedback: jest.fn() }));

// Every frame of the test takes this long.
const FRAME_MS = 16;

describe('LickHost', () => {
    let measure: jest.SpyInstance;
    beforeEach(() => {
        jest.useFakeTimers();
        // The test renderer has no layout, so the layer is told its place.
        const { View } = jest.requireActual<typeof ReactNative>('react-native');
        measure = jest.spyOn(View.prototype as unknown as { measureInWindow: (found: (...box: number[]) => void) => void }, 'measureInWindow')
            .mockImplementation((found) => found(0, 0, 390, 844));
    });
    afterEach(() => {
        act(() => endLick());
        measure.mockRestore();
        jest.useRealTimers();
    });
    const wait = (seconds: number): void => act(() => { jest.advanceTimersByTime(seconds * 1000 + FRAME_MS); });
    const show = () => render(<ThemeProvider><Text>app</Text><LickHost /></ThemeProvider>);

    it('is not there without a lick, and goes away by itself after one', () => {
        const screen = show();
        expect(screen.queryByTestId('lick-layer', { includeHiddenElements: true })).toBeNull();
        act(() => startLick({ kind: 'flower', feet: { x: 145, y: 332 }, unit: 1 }));
        expect(screen.getByTestId('lick-layer', { includeHiddenElements: true })).toBeTruthy();
        wait(9);
        expect(screen.queryByTestId('lick-layer', { includeHiddenElements: true })).toBeNull();
        expect(screen.getByText('app')).toBeTruthy();
    });

    it('can be felt once when a tap makes the tongue let go', () => {
        const screen = show();
        act(() => startLick({ kind: 'flower', feet: { x: 145, y: 332 }, unit: 1 }));
        wait(2);
        expect(tapFeedback).not.toHaveBeenCalled();
        const layer = screen.getByTestId('lick-layer', { includeHiddenElements: true });
        fireEvent(layer, 'responderRelease');
        fireEvent(layer, 'responderRelease');
        expect(tapFeedback).toHaveBeenCalledTimes(1);
    });

    it('gives the page back whole after the black hole', () => {
        const frames: (PageFrame | null)[] = [];
        const stop = onPageFrame((frame) => frames.push(frame));
        show();
        act(() => startLick({ kind: 'blackHole', feet: { x: 145, y: 332 }, unit: 1 }));
        wait(SHOW.ends + 1);
        expect(frames.length).toBeGreaterThan(100);
        expect(frames.at(-1)).toBeNull();
        stop();
    });
});
