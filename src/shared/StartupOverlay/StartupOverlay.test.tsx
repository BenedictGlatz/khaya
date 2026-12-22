import React from 'react';
import { act, render } from '@testing-library/react-native';
import { STARTUP_FADE_MS, STARTUP_MIN_VISIBLE_MS, STARTUP_TINT_MS } from '@core/constants';
import { loadAccentHue } from '@core/storage';
import { deriveAccent } from '@theme/accent';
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

    it('after a quick start stays the minimum time, then fades out and goes away', async () => {
        jest.spyOn(performance, 'now').mockReturnValue(200);
        const { queryByTestId } = render(<StartupOverlay ready errorMessage={null} />);
        await act(async () => undefined);
        act(() => jest.advanceTimersByTime(STARTUP_MIN_VISIBLE_MS - 200 - 1));
        expect(queryByTestId('startup-overlay')?.props.pointerEvents).toBe('auto');

        act(() => jest.advanceTimersByTime(1));
        expect(queryByTestId('startup-overlay')?.props.pointerEvents).toBe('none');
        act(() => jest.advanceTimersByTime(STARTUP_FADE_MS + 50));
        expect(queryByTestId('startup-overlay')).toBeNull();
    });

    it('after a slow start fades out at once', async () => {
        jest.spyOn(performance, 'now').mockReturnValue(STARTUP_MIN_VISIBLE_MS + 2000);
        const { queryByTestId } = render(<StartupOverlay ready errorMessage={null} />);
        await act(async () => undefined);
        act(() => jest.advanceTimersByTime(0));
        expect(queryByTestId('startup-overlay')?.props.pointerEvents).toBe('none');
    });

    it('turns to the chosen accent before it fades out (#435)', async () => {
        // Leaves 100 ms after the change of colour until the loading screen fades out.
        jest.spyOn(performance, 'now').mockReturnValue(STARTUP_MIN_VISIBLE_MS - STARTUP_TINT_MS - 100);
        jest.mocked(loadAccentHue).mockResolvedValueOnce(200);
        const { queryByTestId, toJSON } = render(<StartupOverlay ready errorMessage={null} />);
        await act(async () => undefined);
        const { primarySoft } = deriveAccent(200, true);
        act(() => jest.advanceTimersByTime(STARTUP_TINT_MS / 2));
        expect(JSON.stringify(toJSON())).not.toContain(primarySoft);
        act(() => jest.advanceTimersByTime(STARTUP_TINT_MS / 2 + 50));
        expect(JSON.stringify(toJSON())).toContain(primarySoft);
        expect(queryByTestId('startup-overlay')?.props.pointerEvents).toBe('auto');
    });

    it('waits for the change of colour after a slow start (#435)', async () => {
        jest.spyOn(performance, 'now').mockReturnValue(STARTUP_MIN_VISIBLE_MS + 2000);
        jest.mocked(loadAccentHue).mockResolvedValueOnce(200);
        const { queryByTestId } = render(<StartupOverlay ready errorMessage={null} />);
        await act(async () => undefined);
        act(() => jest.advanceTimersByTime(STARTUP_TINT_MS - 1));
        expect(queryByTestId('startup-overlay')?.props.pointerEvents).toBe('auto');
        act(() => jest.advanceTimersByTime(1 + STARTUP_FADE_MS + 50));
        expect(queryByTestId('startup-overlay')).toBeNull();
    });
});
