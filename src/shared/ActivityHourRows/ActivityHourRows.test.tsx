import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import ActivityHourRows from './index';

const HOURS = { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2.5, stressful: 1.5 };

describe('ActivityHourRows', () => {
    it('shows all six activities and reports the taps', () => {
        const onStep = jest.fn();
        const { getByTestId } = render(<ThemeProvider><ActivityHourRows hours={HOURS} onStep={onStep} testIDPrefix="row" /></ThemeProvider>);
        expect(getByTestId('row-sleep')).toHaveTextContent('8 h');
        fireEvent.press(getByTestId('row-stressful-more'));
        fireEvent.press(getByTestId('row-sit-less'));
        expect(onStep.mock.calls).toEqual([['stressful', 1], ['sit', -1]]);
    });

    it('takes nothing from an activity without hours, and shows only those asked for', () => {
        const onStep = jest.fn();
        const { getByTestId, queryByTestId } = render(
            <ThemeProvider><ActivityHourRows hours={HOURS} onStep={onStep} activities={['sitLie']} testIDPrefix="row" /></ThemeProvider>,
        );
        fireEvent.press(getByTestId('row-sitLie-less'));
        expect(onStep).not.toHaveBeenCalled();
        expect(queryByTestId('row-sleep')).toBeNull();
    });
});
