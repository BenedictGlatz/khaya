import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import type { TodaysActivity } from '@shared/useGoalProfile';
import ActivityCard from './index';

const HOURS = { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 };

const renderCard = (changes: Partial<TodaysActivity> | null, onlyExtras = false) => {
    const activity = changes && { hours: HOURS, type: null, chosenType: null, changed: false, calorieChange: 0, setType: jest.fn(), setHours: jest.fn(), reset: jest.fn(), ...changes };
    const handlers = { onOpenAll: jest.fn(), onOpenProfile: jest.fn() };
    return { activity, ...handlers, ...render(<ThemeProvider><ActivityCard activity={activity} target={2650} onlyExtras={onlyExtras} {...handlers} /></ThemeProvider>) };
};

describe('ActivityCard (#401, #420)', () => {
    it('changes today\'s hours, with sitting making up for it, without kinds of day set up', () => {
        const { getByTestId, queryByTestId, activity, onOpenAll } = renderCard({});
        expect(getByTestId('today-stressful')).toHaveTextContent('2 h');
        expect(queryByTestId('today-day-rest')).toBeNull();
        expect(queryByTestId('today-reset')).toBeNull();
        fireEvent.press(getByTestId('today-stressful-less'));
        expect(activity?.setHours).toHaveBeenCalledWith({ ...HOURS, stressful: 1.5, sit: 9.5 });
        fireEvent.press(getByTestId('activity-all'));
        expect(onOpenAll).toHaveBeenCalled();
    });

    it('offers the kinds of day once set up, and the way back from a change', () => {
        const { getByTestId, activity } = renderCard({ type: 'training', changed: true, calorieChange: -180 });
        fireEvent.press(getByTestId('today-day-rest'));
        expect(activity?.setType).toHaveBeenCalledWith('rest');
        expect(getByTestId('today-change')).toBeTruthy();
        fireEvent.press(getByTestId('today-reset'));
        expect(activity?.reset).toHaveBeenCalled();
    });

    it('only names the kind of day beside the training card (#500)', () => {
        const { getByText, queryByTestId } = renderCard({ type: 'training' }, true);
        expect(getByText('ActivityCard:basis_training')).toBeTruthy();
        expect(queryByTestId('today-day-rest')).toBeNull();
    });

    it('leads to the profile while there is none', () => {
        const { getByTestId, onOpenProfile } = renderCard(null);
        fireEvent.press(getByTestId('activity-open-profile'));
        expect(onOpenProfile).toHaveBeenCalled();
    });
});
