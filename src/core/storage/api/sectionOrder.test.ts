import { moveSectionKey } from './sectionOrder';

const NAMES = { 1: 'Produce', 2: 'Bakery', 3: 'Dairy', 4: 'Frozen' };

describe('moveSectionKey', () => {
    it('moves a section down and renumbers the ones it passed', () => {
        const { names, renumbered } = moveSectionKey(NAMES, '1', 2);
        expect(names).toEqual({ 1: 'Bakery', 2: 'Dairy', 3: 'Produce', 4: 'Frozen' });
        expect([...renumbered]).toEqual([['2', '1'], ['3', '2'], ['1', '3']]);
    });

    it('moves a section up', () => {
        const { names, renumbered } = moveSectionKey(NAMES, '4', 0);
        expect(names).toEqual({ 1: 'Frozen', 2: 'Produce', 3: 'Bakery', 4: 'Dairy' });
        expect(renumbered.get('4')).toBe('1');
        expect(renumbered.get('1')).toBe('2');
    });

    it('changes nothing when the section stays in its place', () => {
        const { names, renumbered } = moveSectionKey(NAMES, '2', 1);
        expect(names).toEqual(NAMES);
        expect(renumbered.size).toBe(0);
    });

    it('keeps a place beyond the end at the end, and ignores an unknown section', () => {
        expect(moveSectionKey(NAMES, '1', 99).names[4]).toBe('Produce');
        expect(moveSectionKey(NAMES, '9', 0).renumbered.size).toBe(0);
    });

    it('closes gaps in the numbering', () => {
        const { names } = moveSectionKey({ 1: 'A', 3: 'C', 7: 'G' }, '7', 0);
        expect(names).toEqual({ 1: 'G', 2: 'A', 3: 'C' });
    });
});
