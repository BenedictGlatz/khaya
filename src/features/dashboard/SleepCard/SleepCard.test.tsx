import React from 'react';
import type { ReactElement } from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { AUTO_SAVE_DELAY_MS } from '@core/constants';
import { importHealthSleep } from '@core/healthImport';
import { loadBedtime, loadSleepDays, saveTypedSleep } from '@core/storage';
import { ThemeProvider } from '@theme/ThemeContext';
import SleepCard, { SleepTile } from './index';

jest.mock('@core/healthImport', () => ({ importHealthSleep: jest.fn(() => Promise.resolve(0)) }));

const TODAY = '2026-12-22';
const HEALTH = { asleep: '23:10', awake: '06:50', minutes: 431 };
const TYPED = { asleep: '22:30', awake: '06:30' };
const show = async (ui: ReactElement) => {
    const screen = render(<ThemeProvider>{ui}</ThemeProvider>);
    await act(async () => { for (let turn = 0; turn < 5; turn++) await Promise.resolve(); });
    return screen;
};
const waitForSave = () => act(async () => { jest.advanceTimersByTime(AUTO_SAVE_DELAY_MS); });

describe('the sleep on Start (#530)', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.clearAllMocks();
        jest.mocked(loadSleepDays).mockResolvedValue({
            [TODAY]: { typed: null, health: HEALTH }, '2026-12-21': { typed: TYPED, health: HEALTH }, '2026-12-20': { typed: TYPED, health: null },
        });
    });
    afterEach(() => jest.useRealTimers());

    it('shows last night, and how regular the times are from three nights on', async () => {
        const { getByTestId } = await show(<SleepCard today={TODAY} />);
        expect(getByTestId('sleep-duration')).toHaveTextContent('SleepCard:duration');
        expect(getByTestId('sleep-times')).toBeTruthy();
        expect(getByTestId('sleep-regularity')).toBeTruthy();
    });

    it('says so without times for last night, and nothing about regularity', async () => {
        jest.mocked(loadSleepDays).mockResolvedValue({ '2026-12-21': { typed: TYPED, health: null } });
        const { getByTestId, queryByTestId } = await show(<SleepCard today={TODAY} />);
        expect(getByTestId('sleep-none')).toBeTruthy();
        expect(queryByTestId('sleep-duration')).toBeNull();
        expect(queryByTestId('sleep-regularity')).toBeNull();
    });

    it('goes by the usual bedtime when the card is passive, and only for a night nothing is known of (#566)', async () => {
        jest.mocked(loadBedtime).mockResolvedValue('23:00');
        const known = await show(<SleepTile today={TODAY} isPassive />);
        expect(known.queryByText('23:00')).toBeNull();
        known.unmount();
        jest.mocked(loadSleepDays).mockResolvedValue({});
        const active = await show(<SleepTile today={TODAY} />);
        expect(active.queryByText('23:00')).toBeNull();
        active.unmount();
        expect((await show(<SleepTile today={TODAY} isPassive />)).getByText('23:00')).toBeTruthy();
        expect((await show(<SleepCard today={TODAY} isPassive />)).getByText('SleepCard:assumed')).toBeTruthy();
        jest.mocked(loadBedtime).mockResolvedValue(null);
    });

    it('corrects one time and takes the other from Apple Health', async () => {
        const { getByTestId } = await show(<SleepCard today={TODAY} />);
        fireEvent.press(getByTestId('sleep-enter'));
        expect(getByTestId('sleep-asleep').props).toMatchObject({ value: '', placeholder: '23:10' });
        // Opening alone makes no typed night.
        await waitForSave();
        expect(saveTypedSleep).not.toHaveBeenCalled();
        fireEvent.changeText(getByTestId('sleep-awake'), '715');
        await waitForSave();
        expect(saveTypedSleep).toHaveBeenCalledWith(TODAY, { asleep: '23:10', awake: '07:15' });
    });

    it('opens another night with its typed times, and removes them', async () => {
        const { getByTestId, queryByTestId } = await show(<SleepCard today={TODAY} />);
        fireEvent.press(getByTestId('sleep-day-2026-12-21'));
        expect(getByTestId('sleep-asleep').props.value).toBe('22:30');
        fireEvent.press(getByTestId('sleep-clear'));
        await waitForSave();
        expect(saveTypedSleep).toHaveBeenCalledWith('2026-12-21', null);
        expect(getByTestId('sleep-asleep').props).toMatchObject({ value: '', placeholder: '23:10' });
        expect(queryByTestId('sleep-clear')).toBeNull();
    });

    it('keeps a change when the night is switched at once', async () => {
        const { getByTestId } = await show(<SleepCard today={TODAY} />);
        fireEvent.press(getByTestId('sleep-day-2026-12-21'));
        fireEvent.changeText(getByTestId('sleep-asleep'), '21:45');
        await act(async () => { fireEvent.press(getByTestId('sleep-chip-6')); });
        expect(getByTestId('sleep-asleep').props.value).toBe('');
        expect(jest.mocked(saveTypedSleep).mock.calls).toEqual([['2026-12-21', { asleep: '21:45', awake: '06:30' }]]);
    });

    it.each(['2560', '07:00'])('does not save %s beside waking up at 07:00', async asleep => {
        jest.mocked(loadSleepDays).mockResolvedValue({});
        const { getByTestId } = await show(<SleepCard today={TODAY} />);
        fireEvent.press(getByTestId('sleep-enter'));
        fireEvent.changeText(getByTestId('sleep-awake'), '07:00');
        fireEvent.changeText(getByTestId('sleep-asleep'), asleep);
        await waitForSave();
        expect(getByTestId('auto-save-problem')).toBeTruthy();
        expect(saveTypedSleep).not.toHaveBeenCalled();
    });

    it('comes as a tile that opens the same sheet, and shows what Apple Health sent meanwhile', async () => {
        jest.mocked(loadSleepDays).mockResolvedValueOnce({});
        jest.mocked(importHealthSleep).mockResolvedValueOnce(1);
        const { getByTestId, getByText } = await show(<SleepTile today={TODAY} />);
        expect(getByText('SleepCard:duration')).toBeTruthy();
        fireEvent.press(getByTestId('sleep-tile'));
        expect(getByTestId('sleep-from-health')).toBeTruthy();
    });
});
