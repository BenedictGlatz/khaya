import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { DEFAULT_ACCENT_HUE, deriveAccent } from '@theme/accent';
import { TONGUE } from '@shared/Chameleon';
import AccentPicker from './AccentPicker';

jest.mock('@shared/useReducedMotion', () => ({ useReducedMotion: () => false }));

// Animation frames run only when a test asks for them, so the chameleon's walk is stepped by hand.
const waitingFrames = new Map<number, FrameRequestCallback>();
let nextFrame = 1;
let frameTime = 0;
const FRAME_MS = 16;
const runFrames = (milliseconds: number) => {
    act(() => {
        for (let passed = 0; passed < milliseconds; passed += FRAME_MS) {
            frameTime += FRAME_MS;
            const due = [...waitingFrames.values()];
            waitingFrames.clear();
            due.forEach((callback) => callback(frameTime));
        }
    });
};

beforeEach(() => {
    waitingFrames.clear();
    jest.spyOn(global, 'requestAnimationFrame').mockImplementation((callback) => {
        waitingFrames.set(nextFrame, callback);
        return nextFrame++;
    });
    jest.spyOn(global, 'cancelAnimationFrame').mockImplementation((frame) => {
        waitingFrames.delete(frame);
    });
});
afterEach(() => jest.restoreAllMocks());

const renderPicker = (hue: number | null, onPick = jest.fn()) => {
    const view = render(
        <ThemeProvider>
            <AccentPicker hue={hue} onPick={onPick} accessibilityLabel="Accent" colorName={(name) => name} testID="picker" />
        </ThemeProvider>,
    );
    return { ...view, onPick };
};

describe('AccentPicker', () => {
    it('names the shown colour, the default lime without a choice', () => {
        expect(renderPicker(null).getByTestId('picker').props.accessibilityValue).toEqual({ text: 'lime' });
        expect(renderPicker(230).getByTestId('picker').props.accessibilityValue).toEqual({ text: 'blue' });
    });

    it('draws past its box, so the leaf swinging above it is not cut off', () => {
        const svg = renderPicker(null).getByTestId('Svg', { includeHiddenElements: true });
        expect(svg).toHaveStyle({ overflow: 'visible' });
    });

    it('moves the hue in steps for a screen reader', () => {
        const { getByTestId, onPick } = renderPicker(null);
        fireEvent(getByTestId('picker'), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
        expect(onPick).toHaveBeenCalledWith(DEFAULT_ACCENT_HUE + 15);
        fireEvent(getByTestId('picker'), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
        expect(onPick).toHaveBeenLastCalledWith(DEFAULT_ACCENT_HUE - 15);
    });

    it('picks the hue under the finger when it lets go', () => {
        const { getByTestId, onPick } = renderPicker(null);
        const band = getByTestId('picker-band');
        // The picker is laid out at its drawing's own width, so a touch at the band's far end is the last hue.
        fireEvent(getByTestId('picker'), 'layout', { nativeEvent: { layout: { width: 308, height: 112 } } });
        act(() => {
            band.props.onResponderGrant({ nativeEvent: { locationX: 300, touches: [] }, touchHistory: { touchBank: [] } });
            band.props.onResponderRelease({ nativeEvent: { locationX: 300, touches: [] }, touchHistory: { touchBank: [] } });
        });
        expect(onPick).toHaveBeenCalledWith(359);
    });
    it('stretches its tongue first, then walks after a colour out of reach', () => {
        const { queryAllByTestId, rerender, unmount } = renderPicker(0);
        // The tongue is the one line in its colour (the SVG mock names every Path just 'Path').
        const tongues = () => queryAllByTestId('Path').filter((path) => path.props.stroke === TONGUE && path.props.strokeWidth === 3.6);
        // Where the tongue leaves the mouth along the band (the mouth rises and falls as it breathes).
        const tongueStart = () => String(tongues()[0]?.props.d).split(' ')[0];
        const restingMouth = tongueStart();

        // Nearby: only the tongue reaches further, the mouth stays where it is.
        rerender(<ThemeProvider><AccentPicker hue={20} onPick={jest.fn()} accessibilityLabel="Accent" colorName={(name) => name} testID="picker" /></ThemeProvider>);
        runFrames(500);
        expect(tongueStart()).toBe(restingMouth);

        // Far away: it pulls its tongue in, turns round, walks there and catches the colour again.
        rerender(<ThemeProvider><AccentPicker hue={359} onPick={jest.fn()} accessibilityLabel="Accent" colorName={(name) => name} testID="picker" /></ThemeProvider>);
        runFrames(160);
        expect(tongues()).toHaveLength(0);
        runFrames(4000);
        expect(tongueStart()).not.toBe(restingMouth);
        unmount();
    });

    it('keeps its old skin while it walks, and takes the new colour once it has caught it', () => {
        const { queryAllByTestId, rerender, unmount } = renderPicker(0);
        // Every fill of the figure: body and leaf are in the skin itself.
        const fills = () => queryAllByTestId('Path').map((path) => String(path.props.fill).toLowerCase());
        const oldSkin = deriveAccent(0, true).primary.toLowerCase();
        const newSkin = deriveAccent(359, true).primary.toLowerCase();
        expect(fills()).toContain(oldSkin);

        rerender(<ThemeProvider><AccentPicker hue={240} onPick={jest.fn()} accessibilityLabel="Accent" colorName={(name) => name} testID="picker" /></ThemeProvider>);
        runFrames(400);
        expect(fills()).toContain(oldSkin);
        expect(fills()).not.toContain(deriveAccent(240, true).primary.toLowerCase());

        rerender(<ThemeProvider><AccentPicker hue={359} onPick={jest.fn()} accessibilityLabel="Accent" colorName={(name) => name} testID="picker" /></ThemeProvider>);
        runFrames(7000);
        expect(fills()).toContain(newSkin);
        expect(fills()).not.toContain(oldSkin);
        unmount();
    });
});
