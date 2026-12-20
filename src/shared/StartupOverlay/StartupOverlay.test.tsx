import React from 'react';
import { act, render } from '@testing-library/react-native';
import { STARTUP_FADE_MS, STARTUP_MIN_VISIBLE_MS } from '@core/constants';
import StartupOverlay from './StartupOverlay';

describe('StartupOverlay', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('stays while the app is not ready', () => {
        const { getByTestId } = render(<StartupOverlay ready={false} errorMessage={null} />);
        act(() => jest.advanceTimersByTime(5000));
        expect(getByTestId('startup-overlay')).toBeTruthy();
    });

    it('after a quick start stays the minimum time, then fades out and goes away', () => {
        jest.spyOn(performance, 'now').mockReturnValue(200);
        const { queryByTestId } = render(<StartupOverlay ready errorMessage={null} />);
        act(() => jest.advanceTimersByTime(STARTUP_MIN_VISIBLE_MS - 200 - 1));
        expect(queryByTestId('startup-overlay')?.props.pointerEvents).toBe('auto');

        act(() => jest.advanceTimersByTime(1));
        expect(queryByTestId('startup-overlay')?.props.pointerEvents).toBe('none');
        act(() => jest.advanceTimersByTime(STARTUP_FADE_MS + 50));
        expect(queryByTestId('startup-overlay')).toBeNull();
    });

    it('after a slow start fades out at once', () => {
        jest.spyOn(performance, 'now').mockReturnValue(STARTUP_MIN_VISIBLE_MS + 2000);
        const { queryByTestId } = render(<StartupOverlay ready errorMessage={null} />);
        act(() => jest.advanceTimersByTime(0));
        expect(queryByTestId('startup-overlay')?.props.pointerEvents).toBe('none');
    });
});
