import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { setShownShares } from '@shared/pageTint';
import { ThemeProvider } from '@theme/ThemeContext';
import CartHero from './CartHero';

describe('CartHero', () => {
    it('shows the total and how much is in the cart, and shares on a tap', () => {
        const onShare = jest.fn();
        const { getByTestId } = render(
            <ThemeProvider>
                <CartHero onSelectView={jest.fn()} dateRange="19.12. – 25.12." totalCost={9.97} itemCount={4} checkedCount={2} onShare={onShare} />
            </ThemeProvider>,
        );
        expect(getByTestId('cart-total')).toHaveTextContent('€9.97');
        expect(getByTestId('cart-progress')).toHaveTextContent('CartHero:inCart');
        fireEvent.press(getByTestId('cart-share'));
        expect(onShare).toHaveBeenCalled();
    });

    it('leaves out the total and the share button while there is nothing to buy', () => {
        const { queryByTestId } = render(
            <ThemeProvider><CartHero onSelectView={jest.fn()} dateRange="" totalCost={0} itemCount={0} checkedCount={0} /></ThemeProvider>,
        );
        expect(queryByTestId('cart-total')).toBeNull();
        expect(queryByTestId('cart-share')).toBeNull();
    });

    it('blends into the background as a swipe moves the list away, as the strip under the status bar does', () => {
        const { getByTestId } = render(
            <ThemeProvider><CartHero onSelectView={jest.fn()} dateRange="" totalCost={0} itemCount={0} checkedCount={0} /></ThemeProvider>,
        );
        // On display: the accent (dark theme).
        expect(getByTestId('cart-hero')).toHaveStyle({ backgroundColor: 'rgba(181, 229, 80, 1)' });
        act(() => setShownShares(new Map([['Diet', 0.5], ['Pantry', 0.5]])));
        expect(getByTestId('cart-hero')).toHaveStyle({ backgroundColor: 'rgba(100, 124, 48, 1)' });
        act(() => setShownShares(new Map([['Diet', 1]])));
        expect(getByTestId('cart-hero')).toHaveStyle({ backgroundColor: 'rgba(19, 18, 16, 1)' });
        act(() => setShownShares(new Map()));
    });
});
