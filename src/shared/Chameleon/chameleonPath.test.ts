import { pathPoints } from './chameleonPath';

describe('pathPoints', () => {
    it('adds up the steps from the start', () => {
        expect(pathPoints('M10 -5l2.5 1-3-.5z')).toEqual([{ x: 10, y: -5 }, { x: 12.5, y: -4 }, { x: 9.5, y: -4.5 }]);
    });

    it('has no points for an empty path', () => {
        expect(pathPoints('')).toEqual([]);
    });
});
