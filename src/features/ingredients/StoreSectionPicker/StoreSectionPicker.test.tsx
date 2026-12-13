import React from 'react';
import type { ReactElement } from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { loadSectionNames, saveSectionNames, deleteSection } from '@core/storage';
import StoreSectionPicker from './StoreSectionPicker';
import { ThemeProvider } from '@theme/ThemeContext';

const renderWithTheme = (ui: ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('StoreSectionPicker', () => {
    beforeEach(() => {
        jest.mocked(loadSectionNames).mockResolvedValue({ 1: 'Produce', 2: 'Dairy', 3: 'Frozen' });
    });

    afterEach(() => {
        jest.mocked(loadSectionNames).mockResolvedValue({});
    });

    it('lists the saved sections and selects one on tap', async () => {
        const onSelect = jest.fn();
        const { findByDisplayValue, getByText } = renderWithTheme(<StoreSectionPicker selected="" onSelect={onSelect} />);
        expect(await findByDisplayValue('Dairy')).toBeTruthy();
        fireEvent.press(getByText('2'));
        expect(onSelect).toHaveBeenCalledWith('2');
    });

    it('selects none', async () => {
        const onSelect = jest.fn();
        const { findByDisplayValue, getByText } = renderWithTheme(<StoreSectionPicker selected="2" onSelect={onSelect} />);
        await findByDisplayValue('Dairy');
        fireEvent.press(getByText('StoreSectionPicker:none'));
        expect(onSelect).toHaveBeenCalledWith('');
    });

    it('saves a renamed section', async () => {
        const { findByDisplayValue } = renderWithTheme(<StoreSectionPicker selected="" onSelect={jest.fn()} />);
        fireEvent.changeText(await findByDisplayValue('Dairy'), 'Milk & cheese');
        expect(saveSectionNames).toHaveBeenCalledWith({ 1: 'Produce', 2: 'Milk & cheese', 3: 'Frozen' });
    });

    it('adds a section numbered above the highest and selects it', async () => {
        const onSelect = jest.fn();
        const { findByDisplayValue, getByText } = renderWithTheme(<StoreSectionPicker selected="" onSelect={onSelect} />);
        await findByDisplayValue('Dairy');
        fireEvent.press(getByText('StoreSectionPicker:addSection'));
        await waitFor(() => expect(onSelect).toHaveBeenCalledWith('4'));
        expect(saveSectionNames).toHaveBeenCalledWith(expect.objectContaining({ 4: 'StoreSectionPicker:sectionPlaceholder' }));
    });

    it('deletes a section after confirmation and moves the selection down', async () => {
        jest.mocked(deleteSection).mockResolvedValue({ 1: 'Produce', 2: 'Frozen' });
        const onSelect = jest.fn();
        const { findByDisplayValue, getAllByLabelText, getByText } = renderWithTheme(
            <StoreSectionPicker selected="3" onSelect={onSelect} />,
        );
        await findByDisplayValue('Dairy');
        // The bins, in section order: the second belongs to section 2.
        fireEvent.press(getAllByLabelText('StoreSectionPicker:deleteSection')[1]!);
        fireEvent.press(getByText('common:confirm'));
        await waitFor(() => expect(deleteSection).toHaveBeenCalledWith('2'));
        expect(onSelect).toHaveBeenCalledWith('2');
    });
});
