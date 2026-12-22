import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import ActivityCard, { nextDayType } from './index';
import type { ActivityCardProps } from './index';

const renderCard = (day: ActivityCardProps['day']) => {
    const handlers = { onChange: jest.fn(), onOpenProfile: jest.fn() };
    return { ...render(<ThemeProvider><ActivityCard day={day} target={2650} {...handlers} /></ThemeProvider>), ...handlers };
};

describe('ActivityCard (#401)', () => {
    it('turns today into another kind of day, and says what was planned', () => {
        const asPlanned = renderCard({ type: 'training', planned: 'training' });
        expect(asPlanned.queryByTestId('activity-planned')).toBeNull();
        fireEvent.press(asPlanned.getByTestId('activity-day-rest'));
        expect(asPlanned.onChange).toHaveBeenCalledWith('rest');
        expect(renderCard({ type: 'rest', planned: 'training' }).getByTestId('activity-planned')).toBeTruthy();
    });

    it('leads to the profile while every day is the same', () => {
        const { getByTestId, queryByTestId, onOpenProfile } = renderCard(null);
        expect(queryByTestId('activity-day-rest')).toBeNull();
        fireEvent.press(getByTestId('activity-set-up'));
        expect(onOpenProfile).toHaveBeenCalled();
    });

    it('goes round the kinds of day on the tile', () => {
        expect([nextDayType('normal'), nextDayType('training'), nextDayType('rest')]).toEqual(['training', 'rest', 'normal']);
    });
});
