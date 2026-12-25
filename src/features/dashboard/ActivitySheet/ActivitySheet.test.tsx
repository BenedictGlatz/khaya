import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import ActivitySheet from './index';

describe('ActivitySheet (#420)', () => {
    it('changes any of the six activities, and leads to the usual day', () => {
        const hours = { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 };
        const activity = { hours, type: null, chosenType: null, changed: false, calorieChange: 0, setType: jest.fn(), setHours: jest.fn(), reset: jest.fn() };
        const onOpenProfile = jest.fn();
        const { getByTestId } = render(
            <ThemeProvider><ActivitySheet visible activity={activity} target={2650} onlyExtras={false} onOpenProfile={onOpenProfile} onClose={jest.fn()} /></ThemeProvider>,
        );
        fireEvent.press(getByTestId('sheet-sleep-more'));
        expect(activity.setHours).toHaveBeenCalledWith({ ...hours, sleep: 8.5, sit: 8.5 });
        fireEvent.press(getByTestId('activity-usual-day'));
        expect(onOpenProfile).toHaveBeenCalled();
    });
});
