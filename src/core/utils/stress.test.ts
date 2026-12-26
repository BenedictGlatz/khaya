import { readStressLevel, stressOn } from './stress';
import type { StressLevel } from './stress';

describe('readStressLevel', () => {
    it('reads a level from 1 to 5, and nothing else', () => {
        expect(readStressLevel(3)).toBe(3);
        expect(readStressLevel(0)).toBeNull();
        expect(readStressLevel(2.5)).toBeNull();
        expect(readStressLevel('4')).toBeNull();
        expect(readStressLevel(undefined)).toBeNull();
    });
});

describe('stressOn', () => {
    it('counts a day that was not rated, or holds nonsense, as 3', () => {
        const levels = { '2026-12-20': 5, '2026-12-21': 9 as StressLevel } as const;
        expect(stressOn(levels, '2026-12-20')).toBe(5);
        expect(stressOn(levels, '2026-12-21')).toBe(3);
        expect(stressOn(levels, '2026-12-22')).toBe(3);
    });
});
