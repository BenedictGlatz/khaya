import React from 'react';
import { render } from '@testing-library/react-native';
import Svg from 'react-native-svg';
import ChameleonShapes from './ChameleonShapes';
import ChameleonAvatar from './ChameleonAvatar';
import { CHAMELEON_FRONT, CHAMELEON_SCENES } from './chameleonArt';
import { chameleonTones } from './chameleonTones';

const LIME = '#B5E550';

describe('ChameleonShapes', () => {
    it('paints every shape in its tone of the skin', () => {
        const tones = chameleonTones(LIME);
        const { getAllByTestId } = render(<Svg><ChameleonShapes shapes={CHAMELEON_SCENES.walking} color={LIME} /></Svg>);
        const fills = getAllByTestId('Path', { includeHiddenElements: true }).map((path) => path.props.fill);
        expect(fills).toEqual(CHAMELEON_SCENES.walking.map((shape) => (shape.fill ? tones[shape.fill] : 'none')));
    });

    it('draws the Zs of its sleep in the given colour', () => {
        const { getAllByTestId } = render(<Svg><ChameleonShapes shapes={CHAMELEON_SCENES.sleeping} color={LIME} markColor="#CFC9BC" /></Svg>);
        const strokes = getAllByTestId('Path', { includeHiddenElements: true }).map((path) => path.props.stroke);
        expect(strokes.filter((stroke) => stroke === '#CFC9BC')).toHaveLength(2);
    });
});

describe('ChameleonAvatar', () => {
    it('draws the figure from the front with its body, at the given width', () => {
        const { getByTestId, getAllByTestId } = render(<ChameleonAvatar width={55} color={LIME} />);
        expect(getByTestId('Svg', { includeHiddenElements: true }).props.width).toBe(55);
        expect(getAllByTestId('Path', { includeHiddenElements: true })).toHaveLength(CHAMELEON_FRONT.body.length + CHAMELEON_FRONT.watching.length);
    });
});
