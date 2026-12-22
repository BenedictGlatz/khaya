import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { loadBodyWeight, loadWaterGoal, saveSaunaDay, saveSaunaDaysOn, saveSaunaWeekdays, saveWaterActivityOn, saveWaterGoal } from '@core/storage';
import WaterCardSettings from './WaterCardSettings';

const renderSettings = () => render(<ThemeProvider><WaterCardSettings /></ThemeProvider>);

describe('WaterCardSettings', () => {
    beforeEach(() => jest.clearAllMocks());

    it('follows the recommendation until changed, and goes back to it', async () => {
        jest.mocked(loadBodyWeight).mockResolvedValueOnce(100);
        const { findByTestId, getByTestId, queryByTestId } = renderSettings();
        expect(await findByTestId('water-goal-recommended')).toBeTruthy();
        // 100 kg: 10 glasses; one more is the user's own goal.
        fireEvent.press(getByTestId('water-goal-more'));
        expect(saveWaterGoal).toHaveBeenLastCalledWith(11);
        fireEvent.press(getByTestId('water-goal-reset'));
        expect(saveWaterGoal).toHaveBeenLastCalledWith(null);
        expect(queryByTestId('water-goal-reset')).toBeNull();
    });

    it('starts from a stored goal and switches sauna days on', async () => {
        jest.mocked(loadWaterGoal).mockResolvedValueOnce(12);
        const { findByTestId, getByTestId } = renderSettings();
        expect(await findByTestId('water-goal-reset')).toBeTruthy();
        fireEvent.press(getByTestId('water-goal-less'));
        expect(saveWaterGoal).toHaveBeenLastCalledWith(11);
        fireEvent(getByTestId('sauna-days'), 'valueChange', true);
        expect(saveSaunaDaysOn).toHaveBeenCalledWith(true);
    });

    it('lets the goal leave out the activity (#421)', async () => {
        const { findByTestId } = renderSettings();
        const counts = await findByTestId('water-counts-activity');
        expect(counts.props.value).toBe(true);
        fireEvent(counts, 'valueChange', false);
        expect(saveWaterActivityOn).toHaveBeenCalledWith(false);
    });

    it('lets today follow its weekday again when that is changed (#426)', async () => {
        const { findByTestId, getByTestId } = renderSettings();
        await findByTestId('water-goal-recommended');
        fireEvent(getByTestId('sauna-days'), 'valueChange', true);
        const weekdays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
        const today = new Date().getDay();
        fireEvent.press(getByTestId(`sauna-weekday-${weekdays[(today + 1) % 7]}`));
        expect(saveSaunaDay).not.toHaveBeenCalled();
        fireEvent.press(getByTestId(`sauna-weekday-${weekdays[today]}`));
        expect(saveSaunaDay).toHaveBeenCalledWith(expect.any(String), null);
    });

    it('picks the weekly sauna days once they are switched on (#399)', async () => {
        const { findByTestId, getByTestId, queryByTestId } = renderSettings();
        await findByTestId('water-goal-recommended');
        expect(queryByTestId('sauna-weekday-wed')).toBeNull();
        fireEvent(getByTestId('sauna-days'), 'valueChange', true);
        fireEvent.press(getByTestId('sauna-weekday-wed'));
        fireEvent.press(getByTestId('sauna-weekday-sun'));
        expect(saveSaunaWeekdays).toHaveBeenLastCalledWith([0, 3]);
        expect(getByTestId('sauna-weekday-wed').props.accessibilityState).toEqual({ checked: true });
        fireEvent.press(getByTestId('sauna-weekday-sun'));
        expect(saveSaunaWeekdays).toHaveBeenLastCalledWith([3]);
    });
});
