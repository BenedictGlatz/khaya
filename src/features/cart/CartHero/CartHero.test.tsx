import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import CartHero from './CartHero';

describe('CartHero', () => {
    it('shows the total and how much is in the cart, and shares on a tap', () => {
        const onShare = jest.fn();
        const { getByTestId } = render(
            <ThemeProvider>
                <CartHero title="List" dateRange="19.12. – 25.12." totalCost={9.97} itemCount={4} checkedCount={2} onShare={onShare} />
            </ThemeProvider>,
        );
        expect(getByTestId('cart-total')).toHaveTextContent('€9.97');
        expect(getByTestId('cart-progress')).toHaveTextContent('CartHero:inCart');
        fireEvent.press(getByTestId('cart-share'));
        expect(onShare).toHaveBeenCalled();
    });

    it('leaves out the total and the share button while there is nothing to buy', () => {
        const { queryByTestId } = render(
            <ThemeProvider><CartHero title="List" dateRange="" totalCost={0} itemCount={0} checkedCount={0} /></ThemeProvider>,
        );
        expect(queryByTestId('cart-total')).toBeNull();
        expect(queryByTestId('cart-share')).toBeNull();
    });
});
