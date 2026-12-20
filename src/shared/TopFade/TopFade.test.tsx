import React from 'react';
import { act, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '@theme/ThemeContext';
import { TOP_FADE_HEIGHT } from '@core/constants';
import TopFade from './TopFade';
import { setTopFadeHidden } from './topFadeStore';

// A phone whose status bar is 47 points tall.
const STATUS_BAR_HEIGHT = 47;
const metrics = {
    frame: { x: 0, y: 0, width: 390, height: 844 },
    insets: { top: STATUS_BAR_HEIGHT, left: 0, right: 0, bottom: 34 },
};

function renderFade(): void {
    render(
        <SafeAreaProvider initialMetrics={metrics}>
            <ThemeProvider>
                <TopFade />
            </ThemeProvider>
        </SafeAreaProvider>,
    );
}

describe('TopFade', () => {
    it('sits right below the status bar and lets touches through', () => {
        renderFade();

        const overlay = screen.getByTestId('top-fade');
        expect(overlay.props.pointerEvents).toBe('none');
        expect(overlay).toHaveStyle({
            position: 'absolute',
            top: STATUS_BAR_HEIGHT,
            height: TOP_FADE_HEIGHT,
        });
    });

    it('fades from the opaque background colour to transparent', () => {
        renderFade();

        const stops = screen.getAllByTestId('Stop');
        expect(stops).toHaveLength(2);
        expect(stops[0]?.props.stopOpacity).toBe(1);
        expect(stops[1]?.props.stopOpacity).toBe(0);
        expect(stops[0]?.props.stopColor).toBe(stops[1]?.props.stopColor);
    });

    it('turns invisible while a screen hides it, and back', () => {
        renderFade();

        act(() => setTopFadeHidden(true));
        expect(screen.getByTestId('top-fade')).toHaveStyle({ opacity: 0 });

        act(() => setTopFadeHidden(false));
        expect(screen.getByTestId('top-fade')).not.toHaveStyle({ opacity: 0 });
    });
});
