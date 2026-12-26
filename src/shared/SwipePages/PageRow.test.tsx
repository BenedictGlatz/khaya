import React from 'react';
import { Animated, Text } from 'react-native';
import { render } from '@testing-library/react-native';
import PageRow from './PageRow';
import type { PageSlide } from './usePageSlide';

const slideOfWidth = (width: number): PageSlide => ({
    offsetX: new Animated.Value(0),
    width,
    onLayout: jest.fn(),
    drag: jest.fn(),
    release: jest.fn(),
});

const renderPage = (step: number) => <Text>{`page ${step}`}</Text>;

describe('PageRow', () => {
    it('draws only the page shown until the area is measured', () => {
        const { getByText, queryByText } = render(<PageRow slide={slideOfWidth(0)} renderPage={renderPage} />);
        expect(getByText('page 0')).toBeTruthy();
        expect(queryByText('page 1')).toBeNull();
    });

    it('lays the previous and next page beside it, out of reach of taps and screen readers', () => {
        const { getByTestId, getByText } = render(<PageRow slide={slideOfWidth(400)} renderPage={renderPage} />);
        expect(getByText('page -1', { includeHiddenElements: true })).toBeTruthy();
        expect(getByText('page 1', { includeHiddenElements: true })).toBeTruthy();
        expect(getByTestId('swipe-page-previous', { includeHiddenElements: true }).props.pointerEvents).toBe('none');
        expect(getByTestId('swipe-page-current').props.pointerEvents).toBe('auto');
        expect(getByTestId('swipe-page-next', { includeHiddenElements: true }).props.pointerEvents).toBe('none');
    });
});
