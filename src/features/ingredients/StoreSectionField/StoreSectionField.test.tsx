import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { loadSectionNames } from '@core/storage';
import { ThemeProvider } from '@theme/ThemeContext';
import StoreSectionField from './StoreSectionField';

describe('StoreSectionField', () => {
    beforeEach(() => {
        jest.mocked(loadSectionNames).mockResolvedValue({ 1: 'Produce', 2: 'Dairy' });
    });
    afterEach(() => {
        jest.mocked(loadSectionNames).mockResolvedValue({});
    });

    it('names the chosen section, or none', async () => {
        const { findByText, rerender, getByText } = render(
            <ThemeProvider><StoreSectionField selected="2" onSelect={jest.fn()} /></ThemeProvider>,
        );
        expect(await findByText('Dairy')).toBeTruthy();
        rerender(<ThemeProvider><StoreSectionField selected="" onSelect={jest.fn()} /></ThemeProvider>);
        expect(getByText('StoreSectionField:none')).toBeTruthy();
    });

    it('opens the sheet of sections, where a tap chooses one', async () => {
        const onSelect = jest.fn();
        const { findByText, getByTestId, findByTestId } = render(
            <ThemeProvider><StoreSectionField selected="" onSelect={onSelect} /></ThemeProvider>,
        );
        await findByText('StoreSectionField:none');
        fireEvent.press(getByTestId('ingredient-section-field'));
        fireEvent.press(await findByTestId('section-name-1'));
        expect(onSelect).toHaveBeenCalledWith('1');
    });
});
