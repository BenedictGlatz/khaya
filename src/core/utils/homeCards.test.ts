import { DEFAULT_HOME_CARDS, homeCardRows, normalizeHomeCards } from './homeCards';

describe('normalizeHomeCards', () => {
    it('gives the default without a stored setting', () => {
        expect(normalizeHomeCards(null)).toEqual(DEFAULT_HOME_CARDS);
        expect(normalizeHomeCards('nonsense')).toEqual(DEFAULT_HOME_CARDS);
    });

    it('keeps a stored order and drops unknown or doubled cards', () => {
        expect(normalizeHomeCards({ order: ['weight', 'radio', 'today', 'weight', 'phase', 'water'], hidden: ['today', 'radio'] }))
            .toEqual({ order: ['weight', 'today', 'phase', 'water', 'sauna', 'stress', 'caffeine', 'activity', 'training', 'steps', 'sleep'], hidden: ['today', 'sauna', 'stress', 'caffeine', 'activity', 'training', 'steps', 'sleep'] });
    });

    it('adds cards the stored setting does not know yet at the end, off if they start off', () => {
        expect(normalizeHomeCards({ order: ['today', 'phase', 'weight'], hidden: [] }))
            .toEqual({ order: ['today', 'phase', 'weight', 'water', 'sauna', 'stress', 'caffeine', 'activity', 'training', 'steps', 'sleep'], hidden: ['water', 'sauna', 'stress', 'caffeine', 'activity', 'training', 'steps', 'sleep'] });
    });

    it('shows the sauna card after the water for whoever had sauna days on the water card (#433)', () => {
        const stored = { order: ['water', 'today', 'phase', 'weight', 'stress', 'caffeine', 'activity'], hidden: ['stress'], compact: ['water'] };
        const moved = normalizeHomeCards(stored, true);
        expect(moved.order.slice(0, 3)).toEqual(['water', 'sauna', 'today']);
        expect(moved.hidden).toEqual(['stress', 'training', 'steps', 'sleep']);
        expect(moved.compact).toEqual(['water', 'sauna']);
        // Without the water card there were none to see, and a card once known stays as it is.
        expect(normalizeHomeCards({ ...stored, hidden: ['water'] }, true).hidden).toContain('sauna');
        expect(normalizeHomeCards({ order: ['water', 'sauna'], hidden: ['sauna'] }, true).hidden).toContain('sauna');
    });
});

describe('small tiles (#331)', () => {
    it('keeps the cards stored as tiles, but not one that has none', () => {
        const stored = { order: ['phase', 'today', 'weight', 'water', 'stress'], hidden: [] };
        expect(normalizeHomeCards({ ...stored, compact: ['water', 'phase', 'radio'] }).compact).toEqual(['water']);
        expect(normalizeHomeCards(stored)).not.toHaveProperty('compact');
    });

    it('puts two tiles that follow each other side by side', () => {
        expect(homeCardRows({ order: ['water', 'stress', 'weight', 'phase', 'today'], hidden: [], compact: ['water', 'stress', 'weight', 'today'] }))
            .toEqual([['water', 'stress'], ['weight'], ['phase'], ['today']]);
        expect(homeCardRows({ order: ['water', 'phase', 'stress', 'weight', 'today'], hidden: ['phase'], compact: ['water', 'stress'] }))
            .toEqual([['water', 'stress'], ['weight'], ['today']]);
    });
});
