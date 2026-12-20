import React from 'react';
import { render } from '@testing-library/react-native';
import Svg from 'react-native-svg';
import Chameleon, { mixColors } from './Chameleon';

describe('mixColors', () => {
    it('mixes two colours by a share', () => {
        expect(mixColors('#000000', '#FFFFFF', 0.5)).toBe('#808080');
        expect(mixColors('#B5E550', '#B5E550', 0.3)).toBe('#b5e550');
    });

    it('keeps the colour when one is not #RRGGBB', () => {
        expect(mixColors('lime', '#FFFFFF', 0.5)).toBe('lime');
    });
});

describe('Chameleon', () => {
    it('draws both poses', () => {
        for (const pose of ['idle', 'happy'] as const) {
            expect(() => render(<Svg><Chameleon color="#B5E550" pose={pose} /></Svg>)).not.toThrow();
        }
    });
});
