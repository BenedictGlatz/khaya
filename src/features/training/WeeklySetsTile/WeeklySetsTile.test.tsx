import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { BODY_PARTS } from '@core/training';
import { ThemeProvider } from '@theme/ThemeContext';
import WeeklySetsTile from './WeeklySetsTile';
import { BACK_MUSCLES, FRONT_MUSCLES } from './figureShapes';

describe('WeeklySetsTile', () => {
    it('opens the page with the bars', () => {
        const onPress = jest.fn();
        render(<ThemeProvider><WeeklySetsTile statusOf={new Map([['chest', 'best']])} onPress={onPress} /></ThemeProvider>);
        fireEvent.press(screen.getByTestId('training-weekly-sets'));
        expect(onPress).toHaveBeenCalled();
    });

    it('draws every body part on one side at least', () => {
        const drawn = new Set([...FRONT_MUSCLES, ...BACK_MUSCLES].map(({ part }) => part));
        expect(BODY_PARTS.filter(part => !drawn.has(part))).toEqual([]);
    });
});
