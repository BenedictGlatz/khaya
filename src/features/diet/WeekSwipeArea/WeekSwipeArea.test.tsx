import React from 'react';
import { Text } from 'react-native';
import { act, render } from '@testing-library/react-native';
// The mock in jest.setup.js keeps the last rendered gesture, to play a swipe.
import * as GestureHandler from 'react-native-gesture-handler';
import WeekSwipeArea from './WeekSwipeArea';

interface PlayablePan {
    handlers: { onEnd: (event: { translationX: number; velocityX: number }) => void };
}
const lastPan = (): PlayablePan => (GestureHandler as unknown as { __lastGesture: () => PlayablePan }).__lastGesture();

const renderArea = (onPrevious = jest.fn(), onNext = jest.fn()) => render(
    <WeekSwipeArea onPrevious={onPrevious} onNext={onNext}>
        <Text>Mo 14</Text>
    </WeekSwipeArea>,
);

describe('WeekSwipeArea on iOS and Android', () => {
    it('shows the date controls it wraps', () => {
        expect(renderArea().getByText('Mo 14')).toBeTruthy();
    });

    it('turns the week by a swipe: left next, right previous, a short slow one nothing', () => {
        const onPrevious = jest.fn();
        const onNext = jest.fn();
        renderArea(onPrevious, onNext);
        act(() => lastPan().handlers.onEnd({ translationX: -80, velocityX: -200 }));
        expect(onNext).toHaveBeenCalledTimes(1);
        act(() => lastPan().handlers.onEnd({ translationX: 80, velocityX: 0 }));
        expect(onPrevious).toHaveBeenCalledTimes(1);
        // 20 px at 100 px per second: neither far nor fast enough.
        act(() => lastPan().handlers.onEnd({ translationX: -20, velocityX: -100 }));
        expect(onNext).toHaveBeenCalledTimes(1);
    });
});
