import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { DISH_IMAGE_REFERENCES } from '@core/dishImage';
import DishAvatar from './DishAvatar';

const PICTURE = DISH_IMAGE_REFERENCES[0]?.svg ?? '';

const renderAvatar = (props: Partial<React.ComponentProps<typeof DishAvatar>>) => render(
    <ThemeProvider>
        <DishAvatar name="banana" image={null} kind="breakfast" imageTestID="avatar-image" {...props} />
    </ThemeProvider>,
);

describe('DishAvatar', () => {
    it('shows the dish own picture when it has one', () => {
        const { getByTestId } = renderAvatar({ image: PICTURE, kind: 'snack' });
        expect(getByTestId('SvgXml', { includeHiddenElements: true })).toBeTruthy();
    });

    it('shows a snack without a picture as its first letter', () => {
        const { getByText } = renderAvatar({ kind: 'snack' });
        expect(getByText('B')).toBeTruthy();
    });

    it('shows the meal drawing for a main meal without a picture', () => {
        const { queryByText, queryByTestId } = renderAvatar({ kind: 'dinner' });
        expect(queryByText('B')).toBeNull();
        expect(queryByTestId('SvgXml', { includeHiddenElements: true })).toBeNull();
    });
});
