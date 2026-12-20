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
        const { findByText, getByText } = renderWithTheme(<StoreSectionPicker selected="" onSelect={onSelect} />);
        expect(await findByText('Dairy')).toBeTruthy();
        fireEvent.press(getByText('2'));
        expect(onSelect).toHaveBeenCalledWith('2');
    });

    it('selects none', async () => {
        const onSelect = jest.fn();
        const { findByText, getByText } = renderWithTheme(<StoreSectionPicker selected="2" onSelect={onSelect} />);
        await findByText('Dairy');
        fireEvent.press(getByText('StoreSectionPicker:none'));
        expect(onSelect).toHaveBeenCalledWith('');
    });

    it('opens a name for typing with its pencil, and saves the new name', async () => {
        const onSelect = jest.fn();
        const { findByText, getByTestId, queryByTestId } = renderWithTheme(<StoreSectionPicker selected="" onSelect={onSelect} />);
        // A tap on a name only chooses its section.
        fireEvent.press(await findByText('Dairy'));
        expect(onSelect).toHaveBeenCalledWith('2');
        expect(queryByTestId('section-name-input-2')).toBeNull();
        fireEvent.press(getByTestId('section-rename-2'));

        fireEvent.changeText(getByTestId('section-name-input-2'), 'Milk & cheese');
        expect(saveSectionNames).toHaveBeenCalledWith({ 1: 'Produce', 2: 'Milk & cheese', 3: 'Frozen' });
        // Done typing: plain text again.
        fireEvent(getByTestId('section-name-input-2'), 'blur');
        expect(queryByTestId('section-name-input-2')).toBeNull();
    });

    it('picks a section up on a long press of its name, without opening it for typing', async () => {
        const { findByText, queryByTestId } = renderWithTheme(<StoreSectionPicker selected="" onSelect={jest.fn()} />);
        fireEvent(await findByText('Dairy'), 'longPress');
        expect(queryByTestId('section-name-input-2')).toBeNull();
    });

    it('adds a section numbered above the highest and selects it', async () => {
        const onSelect = jest.fn();
        const { findByText, getByText } = renderWithTheme(<StoreSectionPicker selected="" onSelect={onSelect} />);
        await findByText('Dairy');
        fireEvent.press(getByText('StoreSectionPicker:addSection'));
        await waitFor(() => expect(onSelect).toHaveBeenCalledWith('4'));
        expect(saveSectionNames).toHaveBeenCalledWith(expect.objectContaining({ 4: 'StoreSectionPicker:sectionPlaceholder' }));
    });

    it('deletes a section after confirmation and moves the selection down', async () => {
        jest.mocked(deleteSection).mockResolvedValue({ 1: 'Produce', 2: 'Frozen' });
        const onSelect = jest.fn();
        const { findByText, getByTestId, getByText } = renderWithTheme(
            <StoreSectionPicker selected="3" onSelect={onSelect} />,
        );
        await findByText('Dairy');
        // The bin shows while a section is being renamed.
        fireEvent.press(getByTestId('section-rename-2'));
        fireEvent.press(getByTestId('section-delete-2'));
        fireEvent.press(getByText('common:delete'));
        await waitFor(() => expect(deleteSection).toHaveBeenCalledWith('2'));
        expect(onSelect).toHaveBeenCalledWith('2');
    });

    it('tells the names it loaded, for the field that shows the chosen one', async () => {
        const onNamesChange = jest.fn();
        renderWithTheme(<StoreSectionPicker selected="" onSelect={jest.fn()} onNamesChange={onNamesChange} />);
        await waitFor(() => expect(onNamesChange).toHaveBeenLastCalledWith({ 1: 'Produce', 2: 'Dairy', 3: 'Frozen' }));
    });
});
