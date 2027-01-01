import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import SleepTips from './SleepTips';

const show = async (today: string) => {
    const screen = render(<ThemeProvider><SleepTips today={today} /></ThemeProvider>);
    await act(async () => undefined);
    return screen;
};

describe('SleepTips (#578)', () => {
    it('keeps the tips until they are asked for, with the lamp and its warning in the dark months', async () => {
        const { getByTestId, getByText, queryByText } = await show('2027-01-10');
        expect(queryByText('SleepTips:dark')).toBeNull();
        fireEvent.press(getByTestId('sleep-tips'));
        expect(getByText('SleepTips:dark')).toBeTruthy();
        expect(getByText('SleepTips:lamp')).toBeTruthy();
        fireEvent.press(getByTestId('sleep-tips'));
        expect(queryByText('SleepTips:dark')).toBeNull();
    });

    it('leaves the lamp out in the bright months', async () => {
        const { getByTestId, getByText, queryByText } = await show('2027-06-10');
        fireEvent.press(getByTestId('sleep-tips'));
        expect(getByText('SleepTips:walk')).toBeTruthy();
        expect(queryByText('SleepTips:lamp')).toBeNull();
    });
});
