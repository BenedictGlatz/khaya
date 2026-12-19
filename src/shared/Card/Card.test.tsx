import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { darkTheme } from '@theme/colors';
import { CARD_EDGE_WIDTH, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import Card from './Card';

const renderCard = (ui: React.ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);
const flatStyle = (node: { props: { style: unknown } }): Record<string, unknown> =>
    Object.assign({}, ...([node.props.style].flat(3).filter(Boolean) as Record<string, unknown>[]));

describe('Card', () => {
    it('draws its content on the card surface', () => {
        const { getByTestId, getByText } = renderCard(<Card testID="card"><Text>Inside</Text></Card>);
        expect(getByText('Inside')).toBeTruthy();
        expect(flatStyle(getByTestId('card'))).toMatchObject({ backgroundColor: darkTheme.surface, borderWidth: CARD_EDGE_WIDTH });
    });

    it('draws a list row with a thin rim', () => {
        const { getByTestId } = renderCard(<Card compact testID="row"><Text>Row</Text></Card>);
        expect(flatStyle(getByTestId('row')).borderWidth).toBe(SMALL_EDGE_WIDTH);
    });

    it('is a button when it can be pressed', () => {
        const onPress = jest.fn();
        const { getByRole } = renderCard(<Card onPress={onPress} accessibilityLabel="Open"><Text>Tap</Text></Card>);
        fireEvent.press(getByRole('button', { name: 'Open' }));
        expect(onPress).toHaveBeenCalledTimes(1);
    });
});
