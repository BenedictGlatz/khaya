import {
    DEFAULT_HOME_CARDS, homeCardGroup, homeCardRows, homeCardSize, movedInGroup, movedOnStart, neighbourOnStart, normalizeHomeCards, withHomeCardGroup,
    withHomeCardSize,
} from './homeCards';
import type { HomeCards } from './homeCards';

describe('normalizeHomeCards', () => {
    it('gives the default without a stored setting', () => {
        expect(normalizeHomeCards(null)).toEqual(DEFAULT_HOME_CARDS);
        expect(normalizeHomeCards('nonsense')).toEqual(DEFAULT_HOME_CARDS);
    });

    it('keeps a stored order within each group and drops unknown or doubled cards', () => {
        expect(normalizeHomeCards({ order: ['weight', 'radio', 'today', 'weight', 'phase', 'water'], hidden: ['today', 'radio'] }))
            .toEqual({ order: ['tree', 'today', 'phase', 'training', 'water', 'weight', 'sauna', 'stress', 'caffeine', 'activity', 'steps', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking'], hidden: ['today', 'sauna', 'stress', 'caffeine', 'activity', 'steps', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking'], compact: ['training'], active: ['water'] });
    });

    it('adds cards the stored setting does not know yet at the end of their group, off if they start off, and the tree at the top', () => {
        expect(normalizeHomeCards({ order: ['today', 'phase', 'weight'], hidden: [] }))
            .toEqual({ order: ['tree', 'today', 'phase', 'training', 'weight', 'water', 'sauna', 'stress', 'caffeine', 'activity', 'steps', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking'], hidden: ['water', 'sauna', 'stress', 'caffeine', 'activity', 'steps', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking'], compact: ['training'], active: [] });
    });

    it('shows the sauna card after the water for whoever had sauna days on the water card (#433)', () => {
        const stored = { order: ['water', 'today', 'phase', 'weight', 'stress', 'caffeine', 'activity'], hidden: ['stress'], compact: ['water'] };
        const moved = normalizeHomeCards(stored, { hadSaunaDays: true });
        expect(moved.order.slice(0, 6)).toEqual(['tree', 'today', 'phase', 'training', 'water', 'sauna']);
        expect(moved.hidden).toEqual(['stress', 'steps', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking']);
        expect(moved.compact).toEqual(['water', 'sauna', 'training']);
        // Without the water card there were none to see, and a card once known stays as it is.
        expect(normalizeHomeCards({ ...stored, hidden: ['water'] }, { hadSaunaDays: true }).hidden).toContain('sauna');
        expect(normalizeHomeCards({ order: ['water', 'sauna'], hidden: ['sauna'] }, { hadSaunaDays: true }).hidden).toContain('sauna');
    });
});

describe('small tiles (#331)', () => {
    it('keeps the cards stored as tiles, but not one that has none', () => {
        const stored = { order: ['phase', 'today', 'weight', 'water', 'stress'], hidden: [] };
        expect(normalizeHomeCards({ ...stored, compact: ['water', 'phase', 'radio'] }).compact).toEqual(['water', 'training']);
        expect(normalizeHomeCards({ ...stored, order: [...stored.order, 'training'] })).not.toHaveProperty('compact');
    });

    it('puts two tiles that follow each other side by side', () => {
        expect(homeCardRows({ order: ['water', 'stress', 'weight', 'phase', 'today'], hidden: [], compact: ['water', 'stress', 'weight', 'today'] }))
            .toEqual([['water', 'stress'], ['weight'], ['phase'], ['today']]);
        expect(homeCardRows({ order: ['water', 'phase', 'stress', 'weight', 'today'], hidden: ['phase'], compact: ['water', 'stress'] }))
            .toEqual([['water', 'stress'], ['weight'], ['today']]);
    });
});

describe('main, active and passive cards (#565)', () => {
    const everyCard = DEFAULT_HOME_CARDS.order;
    const cards: HomeCards = { order: ['phase', 'today', 'water', 'weight', 'steps', 'sauna', 'sleep'], hidden: ['sauna'], compact: ['steps'], active: ['water'] };

    it('lets every shown card go on as it worked before there was a choice', () => {
        expect(normalizeHomeCards({ order: everyCard, hidden: [] }).active).toEqual(['water', 'sauna', 'steps', 'sleep']);
        expect(normalizeHomeCards({ order: everyCard, hidden: [] }, { waterOnlyShown: true, hasSaunaWeekdays: true }).active).toEqual(['steps', 'sleep']);
        expect(normalizeHomeCards({ order: everyCard, hidden: ['water', 'steps'] }).active).toEqual(['sauna', 'sleep']);
    });

    it('keeps the choice once made, whatever older settings say', () => {
        expect(normalizeHomeCards({ order: everyCard, hidden: [], active: [] }).active).toEqual([]);
        expect(normalizeHomeCards({ order: everyCard, hidden: [], active: ['water', 'weight', 'radio'] }, { waterOnlyShown: true }).active).toEqual(['water']);
    });

    it('always shows an active card, small when it was off', () => {
        const read = normalizeHomeCards({ order: everyCard, hidden: ['water', 'weight'], active: ['water'] });
        expect(read.hidden).toEqual(['weight']);
        expect(read.compact).toEqual(['water']);
    });

    it('lets a main card be switched off', () => {
        expect(normalizeHomeCards({ order: everyCard, hidden: ['today', 'training', 'tree'], active: [] }).hidden).toEqual(['tree', 'today', 'training']);
    });

    it('puts the groups one after the other, however they were mixed before', () => {
        const mixed = ['weight', 'training', 'steps', 'heart', 'phase', 'water', 'today', 'tree'];
        expect(normalizeHomeCards({ order: mixed, hidden: [], active: ['water', 'steps'] }).order.slice(0, 8))
            .toEqual(['training', 'phase', 'today', 'tree', 'steps', 'water', 'weight', 'heart']);
    });

    it('knows the group and the size of each card', () => {
        expect((['today', 'training', 'water', 'steps', 'caffeine', 'phase'] as const).map(card => homeCardGroup(cards, card)))
            .toEqual(['main', 'main', 'active', 'passive', 'passive', 'main']);
        expect((['sauna', 'steps', 'water'] as const).map(card => homeCardSize(cards, card))).toEqual(['off', 'compact', 'full']);
    });

    it('changes the size, and shows a card again that becomes active', () => {
        expect(homeCardSize(withHomeCardSize(cards, 'steps', 'full'), 'steps')).toBe('full');
        // Switched off it keeps its last size.
        const off = withHomeCardSize(cards, 'steps', 'off');
        expect(off).toMatchObject({ hidden: ['sauna', 'steps'], compact: ['steps'] });
        expect(withHomeCardGroup(cards, 'sauna', 'active')).toEqual({
            order: ['phase', 'today', 'water', 'sauna', 'weight', 'steps', 'sleep'], hidden: [], compact: ['steps', 'sauna'], active: ['water', 'sauna'],
        });
        expect(withHomeCardGroup(cards, 'water', 'passive')).toEqual({ ...cards, active: [] });
    });

    it('sorts within a group', () => {
        // Passive: weight, steps, sauna, sleep.
        expect(movedInGroup(cards, 'sleep', 1).order).toEqual(['phase', 'today', 'water', 'weight', 'sleep', 'steps', 'sauna']);
        expect(movedInGroup(cards, 'phase', 1).order).toEqual(['today', 'phase', 'water', 'weight', 'steps', 'sauna', 'sleep']);
        expect(movedInGroup(cards, 'phase', 0).order).toEqual(cards.order);
        expect(movedInGroup(cards, 'phase', 9).order).toEqual(cards.order);
    });

    it('moves a card on Start past the next one shown, but not out of its group', () => {
        expect(neighbourOnStart(cards, 'sleep', -1)).toBe('steps');
        expect(movedOnStart(cards, 'sleep', -1).order).toEqual(['phase', 'today', 'water', 'weight', 'sleep', 'steps', 'sauna']);
        expect(movedOnStart(cards, 'water', 1).order).toEqual(cards.order);
        expect(movedOnStart(cards, 'weight', -1).order).toEqual(cards.order);
        expect(neighbourOnStart(cards, 'sauna', 1)).toBeNull();
    });
});
