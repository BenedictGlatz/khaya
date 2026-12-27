import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { loadStepsGoal, saveStepsGoal } from '@core/storage';
import { changeSettingInfo } from '@shared/useSettingInfo';
import { ThemeProvider } from '@theme/ThemeContext';
import StepsCardSettings from './index';

it('changes the goal within its limits, and has the studies when they are on (#542)', async () => {
    jest.mocked(loadStepsGoal).mockResolvedValue(19500);
    const { getByTestId, queryByTestId } = render(<ThemeProvider><StepsCardSettings /></ThemeProvider>);
    await act(async () => { await Promise.resolve(); });
    expect(queryByTestId('study-steps')).toBeNull();
    fireEvent.press(getByTestId('steps-goal-more'));
    fireEvent.press(getByTestId('steps-goal-more'));
    expect(jest.mocked(saveStepsGoal).mock.calls).toEqual([[20000]]);
    await act(() => changeSettingInfo({ studies: true }));
    expect(getByTestId('study-steps')).toBeTruthy();
    await act(() => changeSettingInfo({ studies: false }));
});
