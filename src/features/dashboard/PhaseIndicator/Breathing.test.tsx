import React from 'react';
import { Animated, Text } from 'react-native';
import { render } from '@testing-library/react-native';
import NativeBreathing from './Breathing';

let mockReducedMotion = false;
jest.mock('@shared/useReducedMotion', () => ({ useReducedMotion: () => mockReducedMotion }));

describe('Breathing', () => {
    const start = jest.fn();
    const stop = jest.fn();
    beforeEach(() => {
        jest.clearAllMocks();
        mockReducedMotion = false;
        jest.spyOn(Animated, 'loop').mockReturnValue({ start, stop, reset: jest.fn() });
    });
    afterEach(() => jest.restoreAllMocks());

    const draw = () => render(<NativeBreathing width={300} height={100} feet={{ x: 80, y: 70 }}><Text>figure</Text></NativeBreathing>);

    it('breathes while its page is shown, and stops when it is left', () => {
        const { getByText, unmount } = draw();
        expect(getByText('figure')).toBeTruthy();
        expect(start).toHaveBeenCalledTimes(1);
        expect(stop).not.toHaveBeenCalled();
        unmount();
        expect(stop).toHaveBeenCalledTimes(1);
    });

    it('keeps still with less motion asked for', () => {
        mockReducedMotion = true;
        draw();
        expect(start).not.toHaveBeenCalled();
    });
});
