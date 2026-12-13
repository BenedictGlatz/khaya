import React from 'react';
import { Text } from 'react-native';
import { render, screen, waitFor } from '@testing-library/react-native';
import { loadTabOrder } from '@core/storage';
import TabSwipeArea from './TabSwipeArea';
import type { TabId } from '@shared/BottomNav';

interface PlayableGesture {
    handlers: { onEnd?: (event: { translationX: number; velocityX: number }) => void };
}

// Renders the area on a tab and returns a way to play a finished swipe on it.
const renderOn = (activeTab: TabId) => {
    const onTabPress = jest.fn();
    render(
        <TabSwipeArea activeTab={activeTab} onTabPress={onTabPress}>
            <Text>content</Text>
        </TabSwipeArea>,
    );
    const mock = jest.requireMock<{ __lastGesture: () => PlayableGesture | null }>('react-native-gesture-handler');
    const gesture = mock.__lastGesture();
    expect(screen.getByText('content')).toBeTruthy();
    const swipe = (translationX: number, velocityX = 0): void => {
        gesture?.handlers.onEnd?.({ translationX, velocityX });
    };
    return { onTabPress, swipe };
};

describe('TabSwipeArea', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(loadTabOrder).mockResolvedValue(null);
    });

    it('opens the tab on the right when the finger moves left', async () => {
        const { onTabPress, swipe } = renderOn('home');
        swipe(-150);
        await waitFor(() => expect(onTabPress).toHaveBeenCalledWith('dishes'));
    });

    it('follows the order the user dragged the bar into', async () => {
        jest.mocked(loadTabOrder).mockResolvedValue(['ingredients', 'home', 'cart', 'planner', 'dishes']);
        const { onTabPress, swipe } = renderOn('home');
        swipe(150);
        await waitFor(() => expect(onTabPress).toHaveBeenCalledWith('ingredients'));
    });

    it('does nothing past the end of the bar or for a short drag', async () => {
        const { onTabPress, swipe } = renderOn('planner');
        swipe(150);
        swipe(-20);
        await waitFor(() => expect(loadTabOrder).toHaveBeenCalledTimes(1));
        expect(onTabPress).not.toHaveBeenCalled();
    });
});
