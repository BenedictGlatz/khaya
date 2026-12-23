import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { addDays, toLocalISODate } from '@core/utils/dates';
import { ThemeProvider } from '@theme/ThemeContext';
import RefeedRow from './RefeedRow';

const fromToday = (days: number): string => toLocalISODate(addDays(new Date(), days));

// The row for a cut that began so many days ago, with refeed days by days from today.
const renderRow = (startedDaysAgo: number, days: number[] = []) => {
    const take = jest.fn();
    const takeBack = jest.fn();
    const plan = { start: fromToday(-startedDaysAgo), end: fromToday(60), today: fromToday(0), days: days.map(fromToday) };
    const screen = render(<ThemeProvider><RefeedRow refeed={{ plan, take, takeBack }} /></ThemeProvider>);
    fireEvent.press(screen.getByTestId('refeed-row'));
    return { screen, take, takeBack };
};

describe('RefeedRow', () => {
    it('takes a saved day, and takes a planned one back', () => {
        const { screen, take, takeBack } = renderRow(14, [2]);
        fireEvent.press(screen.getByTestId('refeed-day-3'));
        expect(take).toHaveBeenCalledWith(fromToday(3), false);
        fireEvent.press(screen.getByTestId('refeed-day-2'));
        expect(takeBack).toHaveBeenCalledWith(fromToday(2));
        // Seven are not saved, so there is no whole week to choose.
        expect(screen.queryByTestId('refeed-mode-week')).toBeNull();
    });

    it('takes nothing before two weeks of cut', () => {
        const { screen, take } = renderRow(3);
        fireEvent.press(screen.getByTestId('refeed-day-0'));
        expect(take).not.toHaveBeenCalled();
        expect(screen.getByTestId('refeed-next')).toHaveTextContent('RefeedRow:nextIn');
    });

    it('takes a whole week once seven are saved', () => {
        const { screen, take } = renderRow(56);
        expect(screen.getByTestId('refeed-next')).toHaveTextContent('RefeedRow:full');
        fireEvent.press(screen.getByTestId('refeed-mode-week'));
        fireEvent.press(screen.getByTestId('refeed-day-1'));
        expect(take).toHaveBeenCalledWith(fromToday(1), true);
    });

    it('says when today is one', () => {
        expect(renderRow(20, [0]).screen.getByTestId('refeed-today')).toBeTruthy();
    });
});
