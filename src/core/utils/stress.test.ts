import { readStressLevel } from './stress';

describe('readStressLevel', () => {
    it('reads a level from 1 to 5, and nothing else', () => {
        expect(readStressLevel(3)).toBe(3);
        expect(readStressLevel(0)).toBeNull();
        expect(readStressLevel(2.5)).toBeNull();
        expect(readStressLevel('4')).toBeNull();
        expect(readStressLevel(undefined)).toBeNull();
    });
});
