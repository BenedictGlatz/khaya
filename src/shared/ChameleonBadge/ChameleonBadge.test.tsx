import React from 'react';
import { render } from '@testing-library/react-native';
import { CHAMELEON_SCENES } from '@shared/Chameleon';
import ChameleonBadge from './ChameleonBadge';

describe('ChameleonBadge', () => {
    it('draws a round wash of the given size and colour', () => {
        const { getByTestId } = render(<ChameleonBadge size={200} scene="front" color="#B5E550" washColor="#2A3318" testID="badge" />);
        expect(getByTestId('badge')).toHaveStyle({ width: 200, height: 200, borderRadius: 100, backgroundColor: '#2A3318' });
    });

    it('draws the scene in a box the size of the wash', () => {
        const { getByTestId } = render(<ChameleonBadge size={100} scene="happy" color="#B5E550" washColor="#2A3318" />);
        const svg = getByTestId('Svg', { includeHiddenElements: true });
        expect(svg.props).toMatchObject({ width: 100, height: 100, viewBox: '0 0 180 180' });
    });

    it('draws every shape of the chosen scene, the marks in the given colour', () => {
        const { getAllByTestId } = render(<ChameleonBadge size={100} scene="sleeping" color="#B5E550" washColor="#2A3318" markColor="#CFC9BC" />);
        const paths = getAllByTestId('Path', { includeHiddenElements: true });
        expect(paths).toHaveLength(CHAMELEON_SCENES.sleeping.length);
        expect(paths.some((path) => path.props.stroke === '#CFC9BC')).toBe(true);
    });
});
