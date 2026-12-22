import React from 'react';
import { Linking } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { changeSettingInfo } from '@shared/useSettingInfo';
import StudyNote from './StudyNote';

describe('StudyNote', () => {
    afterEach(() => act(() => changeSettingInfo({ studies: false })));

    it('shows only once the studies are switched on, and opens a source (#400)', async () => {
        const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
        const { getByText, queryByTestId } = render(<ThemeProvider><StudyNote topic="protein" /></ThemeProvider>);
        expect(queryByTestId('study-protein')).toBeNull();
        await act(() => changeSettingInfo({ studies: true }));
        expect(getByText('StudyNote:protein')).toBeTruthy();
        fireEvent.press(getByText('Morton et al. 2018'));
        expect(openURL).toHaveBeenCalledWith('https://pubmed.ncbi.nlm.nih.gov/28698222/');
    });
});
