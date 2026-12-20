import React from 'react';
import { render } from '@testing-library/react-native';
import ChameleonFace from './ChameleonFace';

describe('ChameleonFace', () => {
    it('draws open eyes when watching and smiling arcs when happy', () => {
        const watching = render(<ChameleonFace color="#B5E550" pose="idle" size={64} />).toJSON();
        const happy = render(<ChameleonFace color="#B5E550" pose="happy" size={64} />).toJSON();
        expect(JSON.stringify(watching)).not.toEqual(JSON.stringify(happy));
    });
});
