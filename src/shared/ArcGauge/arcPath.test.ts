import { arcPaths, arcPiece } from './arcPath';

const circle = { centerX: 130, centerY: 110, radius: 96 };

describe('arcPiece', () => {
    it('runs from the bottom left over the top to the bottom right', () => {
        // 210° and -30°: both ends lie below the centre, mirrored.
        expect(arcPiece(circle, 0, 1)).toBe('M46.9 158.0 A 96 96 0 1 1 213.1 158.0');
    });

    it('takes the short way for a piece under half a circle', () => {
        expect(arcPiece(circle, 0, 0.5)).toBe('M46.9 158.0 A 96 96 0 0 1 130.0 14.0');
    });

    it('draws nothing for a piece too short to see', () => {
        expect(arcPiece(circle, 0.5, 0.5)).toBeNull();
    });
});

describe('arcPaths', () => {
    it('fills as far as the share and leaves the rest as the track', () => {
        const paths = arcPaths(circle, 0.5, 0);
        expect(paths.filled).toBe(arcPiece(circle, 0, 0.5));
        expect(paths.track).toBe(arcPiece(circle, 0.5, 1));
        expect(paths.over).toBeNull();
    });

    it('shows a full arc without a track once the target is reached', () => {
        expect(arcPaths(circle, 1.4, 0)).toEqual({ filled: arcPiece(circle, 0, 1), track: null, over: null });
    });

    it('splits the whole arc into the target and the overshoot, with a gap between', () => {
        const paths = arcPaths(circle, 0.8, 0.2);
        expect(paths.track).toBeNull();
        expect(paths.filled).toBe(arcPiece(circle, 0, 0.8 - 0.0375));
        expect(paths.over).toBe(arcPiece(circle, 0.8 + 0.0375, 1));
    });

    it('keeps a stub of a tiny overshoot visible', () => {
        expect(arcPaths(circle, 0.99, 0.01).over).toBe(arcPiece(circle, 0.96, 1));
    });
});
