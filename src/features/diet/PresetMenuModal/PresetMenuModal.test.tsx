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
        const { getByText, getByLabelText, findByText } = renderModal();
        fireEvent.press(getByText('PresetMenuHome:saveCurrentWeek'));
        fireEvent.changeText(getByLabelText('SavePresetPage:title'), 'Empty');
        fireEvent.press(getByText('SavePresetPage:savePreset'));
        expect(await findByText('PresetMenuModal:emptyWeekTitle')).toBeTruthy();
        expect(saveWeekPreset).not.toHaveBeenCalled();
    });

    it('lists the saved presets and deletes one after confirming', async () => {
        jest.mocked(loadAllWeekPresets).mockResolvedValue([preset]);
        const { getByText, getByLabelText, findByText } = renderModal();
        fireEvent.press(getByText('PresetMenuHome:loadPreset'));
        expect(await findByText('Bulk')).toBeTruthy();
        fireEvent.press(getByLabelText('common:delete'));
        expect(getByText('PresetMenuModal:deletePresetTitle')).toBeTruthy();
        fireEvent.press(getByText('common:delete'));
        await waitFor(() => expect(deleteWeekPreset).toHaveBeenCalledWith('p1'));
    });
});
