import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { DEFAULT_ACCENT_HUE } from '@theme/accent';
import AccentPicker from './AccentPicker';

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
        band.props.onResponderGrant({ nativeEvent: { locationX: 300, touches: [] }, touchHistory: { touchBank: [] } });
        band.props.onResponderRelease({ nativeEvent: { locationX: 300, touches: [] }, touchHistory: { touchBank: [] } });
        expect(onPick).toHaveBeenCalledWith(359);
    });
});
