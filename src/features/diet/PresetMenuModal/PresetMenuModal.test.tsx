import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { deleteWeekPreset, getWeekMealData, loadAllWeekPresets, saveWeekPreset } from '@core/storage';
import type { WeekPreset } from '@core/storage/types';
import { ThemeProvider } from '@theme/ThemeContext';
import { buildWeek } from '@features/diet/plannerWeek';
import PresetMenuModal from './PresetMenuModal';

const preset: WeekPreset = { id: 'p1', name: 'Bulk', createdAt: '2026-12-01T00:00:00.000Z', days: { '0': { lunch: [1, 2] } } };

const renderModal = () => render(
    <ThemeProvider>
        <PresetMenuModal visible week={buildWeek(1, 0, new Date(2026, 11, 13))} onClose={jest.fn()} onPresetLoaded={jest.fn()} />
    </ThemeProvider>,
);

describe('PresetMenuModal', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(loadAllWeekPresets).mockResolvedValue([]);
        jest.mocked(getWeekMealData).mockResolvedValue({});
    });

    it('says so instead of saving an empty week', async () => {
        const { getByText, getByTestId, findByText } = renderModal();
        fireEvent.press(getByText('PresetMenuHome:saveCurrentWeek'));
        fireEvent.changeText(getByTestId('preset-name'), 'Empty');
        fireEvent.press(getByTestId('preset-save'));
        expect(await findByText('PresetMenuModal:emptyWeekTitle')).toBeTruthy();
        expect(saveWeekPreset).not.toHaveBeenCalled();
    });

    it('lists the saved presets and deletes one after confirming', async () => {
        jest.mocked(loadAllWeekPresets).mockResolvedValue([preset]);
        const { getByText, getByTestId, findByText } = renderModal();
        fireEvent.press(getByText('PresetMenuHome:loadPreset'));
        expect(await findByText('Bulk')).toBeTruthy();
        fireEvent.press(getByTestId('preset-delete-p1'));
        expect(getByText('PresetMenuModal:deletePresetTitle')).toBeTruthy();
        fireEvent.press(getByTestId('preset-dialog-confirm'));
        await waitFor(() => expect(deleteWeekPreset).toHaveBeenCalledWith('p1'));
    });

    it('asks before loading a preset, then closes and tells the planner', async () => {
        jest.mocked(loadAllWeekPresets).mockResolvedValue([preset]);
        const onClose = jest.fn();
        const onPresetLoaded = jest.fn();
        const { getByText, getByTestId, findByText } = render(
            <ThemeProvider>
                <PresetMenuModal visible week={buildWeek(1, 0, new Date(2026, 11, 13))} onClose={onClose} onPresetLoaded={onPresetLoaded} />
            </ThemeProvider>,
        );
        fireEvent.press(getByText('PresetMenuHome:loadPreset'));
        await findByText('Bulk');
        fireEvent.press(getByTestId('preset-load-p1'));
        expect(getByText('PresetMenuModal:loadPresetTitle')).toBeTruthy();
        fireEvent.press(getByTestId('preset-dialog-confirm'));
        expect(onClose).toHaveBeenCalled();
        await waitFor(() => expect(onPresetLoaded).toHaveBeenCalled());
    });

    it('shows the chameleon while no preset is saved', async () => {
        const { getByText, findByText } = renderModal();
        fireEvent.press(getByText('PresetMenuHome:loadPreset'));
        expect(await findByText('LoadPresetPage:noPresetsTitle')).toBeTruthy();
    });

    it('builds a preset on a page of its own, which a notice does not empty', async () => {
        const { getByTestId, queryByTestId, findByText, getByText } = renderModal();
        fireEvent.press(getByTestId('preset-menu-create'));
        expect(getByTestId('preset-create-page')).toBeTruthy();
        expect(queryByTestId('preset-sheet')).toBeNull();

        // Saving with no dishes shows a notice; afterwards the name is still there.
        fireEvent.changeText(getByTestId('preset-create-name'), 'Cut');
        fireEvent.press(getByTestId('preset-create-save'));
        expect(await findByText('PresetMenuModal:emptyPresetTitle')).toBeTruthy();
        fireEvent.press(getByTestId('preset-dialog-ok'));
        expect(getByTestId('preset-create-name').props.value).toBe('Cut');

        // Back leads to the menu sheet.
        fireEvent.press(getByTestId('preset-create-back'));
        expect(queryByTestId('preset-create-page')).toBeNull();
        expect(getByText('PresetMenuModal:weekPresets')).toBeTruthy();
    });
});
