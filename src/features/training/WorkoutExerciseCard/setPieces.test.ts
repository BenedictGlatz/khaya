import type { LoggedSet } from '@core/training';
import { setPieces, setToDo } from './setPieces';

// One letter for each set: d done, o open.
const sets = (pattern: string): LoggedSet[] => [...pattern].map(letter => ({ kg: null, reps: 8, at: letter === 'd' ? 1 : null }));
const row = (pattern: string): string => setPieces(sets(pattern)).map(piece => `${piece.is}${'index' in piece ? piece.index : ''}${'count' in piece ? `×${piece.count}` : ''}`).join(' ');

describe('setPieces', () => {
    it('shows each of a few sets', () => {
        expect(row('oooo')).toBe('now0 later1 later2 later3');
        expect(row('ddoo')).toBe('done0 done1 now2 later3');
        expect(row('dddd')).toBe('done0 done1 done2 done3');
    });

    it('does a set again that was taken back, wherever it is', () => {
        expect(row('oddo')).toBe('now0 done1 done2 later3');
        expect(setToDo(sets('dod'))).toBe(1);
        expect(setToDo(sets('dd'))).toBe(-1);
    });

    it('puts many together: those done as one, those left as a number', () => {
        expect(row('dddooo')).toBe('allDone2×3 now3 later4 later5');
        expect(row('dooooooo')).toBe('done0 now1 more×6');
        expect(row('ooooo')).toBe('now0 more×4');
        expect(row('ddddd')).toBe('allDone4×5');
    });
});
