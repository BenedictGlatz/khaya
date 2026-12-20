import React from 'react';
import { render } from '@testing-library/react-native';
import ChameleonBadge from './ChameleonBadge';

describe('ChameleonBadge', () => {
    it('draws a round wash of the given size and colour', () => {
        const { getByTestId } = render(<ChameleonBadge size={200} pose="idle" color="#B5E550" washColor="#2A3318" testID="badge" />);
        expect(getByTestId('badge')).toHaveStyle({ width: 200, height: 200, borderRadius: 100, backgroundColor: '#2A3318' });
    });

    it('fits the chameleon inside the wash', () => {
        const { getByTestId } = render(<ChameleonBadge size={100} pose="happy" color="#B5E550" washColor="#2A3318" />);
        expect(getByTestId('Svg', { includeHiddenElements: true }).props.width).toBe(85);
    });

    it('centres the drawing itself, which sits low in its box', () => {
        const { getByTestId } = render(<ChameleonBadge size={100} pose="idle" color="#B5E550" washColor="#2A3318" />);
        const group = getByTestId('Svg', { includeHiddenElements: true }).props.children;
        expect(group.props.transform).toBe('translate(0.7 -14.8)');
    });
});
