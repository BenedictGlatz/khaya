import { INVALID_BODY_FAT, bodyFatToSave, parseWeight, stepWeight } from './weightEntry';

describe('parseWeight', () => {
    it('reads a dot or a comma as the decimal mark', () => {
        expect(parseWeight('75.5')).toBe(75.5);
        expect(parseWeight(' 75,5 ')).toBe(75.5);
    });

    it('refuses what cannot be a body weight', () => {
        expect(parseWeight('')).toBeNull();
        expect(parseWeight('abc')).toBeNull();
        expect(parseWeight('0')).toBeNull();
        expect(parseWeight('-70')).toBeNull();
        expect(parseWeight('7500')).toBeNull();
    });
});

describe('stepWeight', () => {
    it('steps the typed weight by a tenth, comma or point', () => {
        expect(stepWeight('95.4', 0.1, null)).toBe('95.5');
        expect(stepWeight('95,4', -0.1, null)).toBe('95.3');
    });

    it('starts from the fallback when the field is empty, and leaves it alone without one', () => {
        expect(stepWeight('', 0.1, 80)).toBe('80.1');
        expect(stepWeight('', 0.1, null)).toBe('');
    });

    it('never steps below nothing', () => {
        expect(stepWeight('0.1', -0.1, null)).toBe('0.1');
    });
});

describe('bodyFatToSave', () => {
    const caliper = { percent: 18.5, source: 'caliper' as const };

    it('removes the body fat when the field is emptied', () => {
        expect(bodyFatToSave(' ', caliper)).toBeNull();
    });

    it('keeps where an unchanged value came from, and counts a changed one as typed in', () => {
        expect(bodyFatToSave('18,5', caliper)).toBe(caliper);
        expect(bodyFatToSave('17', caliper)).toEqual({ percent: 17, source: 'manual' });
        expect(bodyFatToSave('17', undefined)).toEqual({ percent: 17, source: 'manual' });
        expect(bodyFatToSave('17', caliper, 'tape')).toEqual({ percent: 17, source: 'tape' });
    });

    it('says when the field holds no plausible body fat', () => {
        expect(bodyFatToSave('90', caliper)).toBe(INVALID_BODY_FAT);
    });
});
