import { formatPortion, portionAtPosition, positionOfPortion, sliderMaxFor, snapPortion } from './portionMath';

describe('snapPortion', () => {
    it('rounds to tenths and keeps between 0.1 and the end', () => {
        expect(snapPortion(1.26, 4)).toBe(1.3);
        expect(snapPortion(0.1 + 0.2, 4)).toBe(0.3);
        expect(snapPortion(0, 4)).toBe(0.1);
        expect(snapPortion(7, 4)).toBe(4);
    });
});

describe('sliderMaxFor', () => {
    it('is 3 portions unless the meal already has more', () => {
        expect(sliderMaxFor(1)).toBe(3);
        expect(sliderMaxFor(5.5)).toBe(6);
    });
});

describe('portionAtPosition and positionOfPortion', () => {
    const width = 390; // 39 steps of 10 px from 0.1 to 4

    it('maps the track from 0.1 on the left to the end on the right', () => {
        expect(portionAtPosition(0, width, 4)).toBe(0.1);
        expect(portionAtPosition(width, width, 4)).toBe(4);
        expect(portionAtPosition(90, width, 4)).toBe(1);
        expect(portionAtPosition(94, width, 4)).toBe(1);
        expect(portionAtPosition(96, width, 4)).toBe(1.1);
    });

    it('holds at the ends when the finger goes past them', () => {
        expect(portionAtPosition(-50, width, 4)).toBe(0.1);
        expect(portionAtPosition(width + 50, width, 4)).toBe(4);
    });

    it('puts a count back where it was read', () => {
        expect(positionOfPortion(1, width, 4)).toBeCloseTo(90);
        expect(portionAtPosition(positionOfPortion(2.3, width, 4), width, 4)).toBe(2.3);
    });

    it('does not divide by a track that is not laid out yet', () => {
        expect(portionAtPosition(10, 0, 4)).toBe(0.1);
    });
});

describe('formatPortion', () => {
    it('writes one decimal at most, in the language\'s way', () => {
        expect(formatPortion(1, 'en')).toBe('1');
        expect(formatPortion(1.5, 'en')).toBe('1.5');
        expect(formatPortion(1.5, 'de')).toBe('1,5');
    });
});
