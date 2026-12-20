import React from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';
import { DISH_IMAGE_REFERENCES } from '@core/dishImage';
import DishImage from './DishImage';

const SHAKE = DISH_IMAGE_REFERENCES[3]?.svg ?? '';
const fallback = <Text>M</Text>;

describe('DishImage', () => {
    it('draws a valid picture, rewritten, at the size given', () => {
        const { getByTestId, queryByText } = render(<DishImage image={SHAKE} size={40} fallback={fallback} />);
        const svg = getByTestId('SvgXml', { includeHiddenElements: true });
        expect(svg.props.xml).toContain('<svg viewBox="0 0 48 48">');
        expect(svg.props.width).toBe(40);
        expect(queryByText('M')).toBeNull();
    });

    it('shows the placeholder without a picture', () => {
        const { getByText, queryByTestId } = render(<DishImage image={null} size={40} fallback={fallback} />);
        expect(getByText('M')).toBeTruthy();
        expect(queryByTestId('SvgXml', { includeHiddenElements: true })).toBeNull();
    });

    it('falls back to the placeholder for a picture that does not pass the check', () => {
        const { getByText, queryByTestId } = render(
            <DishImage image={'<svg viewBox="0 0 48 48"><script>alert(1)</script></svg>'} size={40} fallback={fallback} />,
        );
        expect(getByText('M')).toBeTruthy();
        expect(queryByTestId('SvgXml', { includeHiddenElements: true })).toBeNull();
    });
});
