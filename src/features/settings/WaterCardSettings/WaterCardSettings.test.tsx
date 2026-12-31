import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { loadBodyWeight, loadWaterCardMode, loadWaterGoal, saveWaterActivityOn, saveWaterCardMode, saveWaterGoal, saveWaterPerHour } from '@core/storage';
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

    it('starts from a stored goal', async () => {
        jest.mocked(loadWaterGoal).mockResolvedValueOnce(12);
        const { findByTestId, getByTestId } = renderSettings();
        expect(await findByTestId('water-goal-reset')).toBeTruthy();
        fireEvent.press(getByTestId('water-goal-less'));
        expect(saveWaterGoal).toHaveBeenLastCalledWith(11);
    });

    it('switches between counting and only showing, and keeps the goal in both (#527)', async () => {
        jest.mocked(loadWaterCardMode).mockResolvedValueOnce('show');
        const { findByText, getByTestId, getByText } = renderSettings();
        expect(await findByText('WaterCardSettings:showHint')).toBeTruthy();
        expect(getByTestId('water-goal-more')).toBeTruthy();
        fireEvent.press(getByTestId('water-mode-track'));
        expect(saveWaterCardMode).toHaveBeenLastCalledWith('track');
        expect(getByText('WaterCardSettings:trackHint')).toBeTruthy();
        fireEvent.press(getByTestId('water-mode-show'));
        expect(saveWaterCardMode).toHaveBeenLastCalledWith('show');
    });

    it('lets the goal leave out the activity (#421), and sets what an hour adds (#438)', async () => {
        const { findByTestId, getByTestId, queryByTestId } = renderSettings();
        await findByTestId('water-goal-recommended');
        fireEvent.press(getByTestId('water-per-hour-more'));
        expect(saveWaterPerHour).toHaveBeenCalledWith(3);
        const counts = getByTestId('water-counts-activity');
        expect(counts.props.value).toBe(true);
        fireEvent(counts, 'valueChange', false);
        expect(saveWaterActivityOn).toHaveBeenCalledWith(false);
        expect(queryByTestId('water-per-hour')).toBeNull();
    });
});
