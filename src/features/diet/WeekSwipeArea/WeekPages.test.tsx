import React from 'react';
import { Animated, Text } from 'react-native';
import { render } from '@testing-library/react-native';
import WeekPages from './WeekPages';
import type { WeekSlide } from './useWeekSlide';

const slideOfWidth = (width: number): WeekSlide => ({
    offsetX: new Animated.Value(0),
    width,
    onLayout: jest.fn(),
    drag: jest.fn(),
    release: jest.fn(),
});

const renderWeek = (step: number) => <Text>{`week ${step}`}</Text>;

describe('WeekPages', () => {
    it('draws only the week shown until the area is measured', () => {
        const { getByText, queryByText } = render(<WeekPages slide={slideOfWidth(0)} renderWeek={renderWeek} />);
        expect(getByText('week 0')).toBeTruthy();
        expect(queryByText('week 1')).toBeNull();
    });

    it('lays the previous and next week beside it, out of reach of taps and screen readers', () => {
        const { getByTestId, getByText } = render(<WeekPages slide={slideOfWidth(400)} renderWeek={renderWeek} />);
        expect(getByText('week -1', { includeHiddenElements: true })).toBeTruthy();
        expect(getByText('week 1', { includeHiddenElements: true })).toBeTruthy();
        expect(getByTestId('week-page-previous', { includeHiddenElements: true }).props.pointerEvents).toBe('none');
        expect(getByTestId('week-page-current').props.pointerEvents).toBe('auto');
        expect(getByTestId('week-page-next', { includeHiddenElements: true }).props.pointerEvents).toBe('none');
    });
});
