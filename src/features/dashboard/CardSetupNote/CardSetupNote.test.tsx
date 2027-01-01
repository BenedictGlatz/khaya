import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { loadCardSetupSeen, saveCardSetupSeen } from '@core/storage';
import { ThemeProvider } from '@theme/ThemeContext';
import CardSetupNote from './CardSetupNote';

const show = async (isSeen: boolean) => {
    jest.mocked(loadCardSetupSeen).mockResolvedValue(isSeen);
    const onOpen = jest.fn();
    const screen = render(<ThemeProvider><CardSetupNote onOpen={onOpen} /></ThemeProvider>);
    await act(async () => undefined);
    return { ...screen, onOpen };
};

describe('CardSetupNote (#566)', () => {
    it('leads to the choice, or goes for good', async () => {
        const { getByTestId, queryByTestId, onOpen } = await show(false);
        fireEvent.press(getByTestId('card-setup-open'));
        expect(onOpen).toHaveBeenCalled();
        fireEvent.press(getByTestId('card-setup-later'));
        expect(saveCardSetupSeen).toHaveBeenCalled();
        expect(queryByTestId('card-setup-note')).toBeNull();
    });

    it('says nothing to whoever was asked already', async () => {
        expect((await show(true)).queryByTestId('card-setup-note')).toBeNull();
    });
});
