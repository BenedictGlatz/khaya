import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { act, render } from '@testing-library/react-native';
import SuctionPiece from './SuctionPiece';
import { endLick, showPageFrame, startLick } from './lickStore';
import { SHOW } from './suction';

const HOLE = { x: 200, y: 500 };
const MARGIN = { marginTop: -12 };

describe('SuctionPiece', () => {
    let measure: jest.SpyInstance;
    beforeEach(() => {
        // The test renderer has no layout, so the piece is told its place.
        measure = jest.spyOn(View.prototype as unknown as { measureInWindow: (found: (...box: number[]) => void) => void }, 'measureInWindow')
            .mockImplementation((found) => found(16, 100, 358, 80));
    });
    afterEach(() => {
        act(() => endLick());
        measure.mockRestore();
    });

    it('is moved only during the show, and stands there without a transform afterwards', () => {
        const screen = render(<SuctionPiece style={MARGIN}><Text>card</Text></SuctionPiece>);
        const style = () => StyleSheet.flatten(screen.root.props.style);
        expect(style()).toEqual(MARGIN);

        act(() => startLick({ kind: 'blackHole', feet: { x: 145, y: 332 }, unit: 1 }));
        // Once to be measured in its place, once halfway into the hole.
        for (const time of [SHOW.opens, SHOW.lastPiece + SHOW.pieceSeconds / 2]) {
            act(() => showPageFrame({ effect: 'blackHole', time, hole: HOLE, strength: 1 }));
        }
        expect(style()).toMatchObject({ ...MARGIN, transform: expect.any(Array) });

        act(() => endLick());
        expect(style()).toEqual(MARGIN);
        expect(screen.getByText('card')).toBeTruthy();
    });
});
