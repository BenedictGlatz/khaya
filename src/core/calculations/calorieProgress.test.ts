import { calorieBar, calorieStatus } from './calorieProgress';

describe('calorieStatus', () => {
    it('counts the calories left below the target and its tolerance', () => {
        expect(calorieStatus(1440, 3046, 50)).toEqual({ kind: 'left', kcal: 1606 });
    });

    it('is on target within the tolerance, either way', () => {
        expect(calorieStatus(3000, 3046, 50)).toEqual({ kind: 'onTarget' });
        expect(calorieStatus(3090, 3046, 50)).toEqual({ kind: 'onTarget' });
    });

    it('counts the calories too many beyond the tolerance', () => {
        expect(calorieStatus(3166, 3046, 50)).toEqual({ kind: 'over', kcal: 120 });
    });

    it('shows nothing eaten as all left, also without a target', () => {
        expect(calorieStatus(0, 0, 50)).toEqual({ kind: 'left', kcal: 0 });
    });
});

describe('calorieBar', () => {
    it('fills with the share eaten', () => {
        expect(calorieBar(1500, 3000, 50)).toEqual({ filled: 0.5, over: 0 });
    });

    it('stays full and in the accent colour within the tolerance over the target', () => {
        expect(calorieBar(3040, 3000, 50)).toEqual({ filled: 1, over: 0 });
    });

    it('turns the part beyond the target to the warning colour, at least a sliver', () => {
        const bar = calorieBar(3300, 3000, 50);
        expect(bar.over).toBeCloseTo(300 / 3300);
        expect(bar.filled + bar.over).toBeCloseTo(1);
        expect(calorieBar(3060, 3000, 50).over).toBe(0.07);
    });

    it('stays empty without a target', () => {
        expect(calorieBar(500, 0, 50)).toEqual({ filled: 0, over: 0 });
    });
});
