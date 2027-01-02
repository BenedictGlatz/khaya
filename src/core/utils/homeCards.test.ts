import {
    DEFAULT_HOME_CARDS, homeCardGroup, homeCardRows, homeCardSizes, chosenHomeCardSize, homeCardSize, movedInGroup, movedOnStart, neighbourOnStart, normalizeHomeCards, withHomeCardGroup,
    withHomeCardSize,
} from './homeCards';
import type { HomeCards } from './homeCards';

describe('normalizeHomeCards', () => {
    it('gives the default without a stored setting', () => {
        expect(normalizeHomeCards(null)).toEqual(DEFAULT_HOME_CARDS);
        expect(normalizeHomeCards('nonsense')).toEqual(DEFAULT_HOME_CARDS);
    });

    it('keeps a stored order within each group and drops unknown or doubled cards', () => {
        expect(normalizeHomeCards({ order: ['heart', 'radio', 'today', 'heart', 'phase', 'water'], hidden: ['today', 'radio'] }))
            .toEqual({ order: ['tree', 'today', 'phase', 'training', 'water', 'heart', 'sauna', 'stress', 'caffeine', 'activity', 'steps', 'sleep', 'contacts', 'sunscreen', 'alcohol', 'smoking'], hidden: ['today', 'sauna', 'stress', 'caffeine', 'activity', 'steps', 'sleep', 'contacts', 'sunscreen', 'alcohol', 'smoking'], compact: ['training'], active: ['water'] });
    });

    it('adds cards the stored setting does not know yet at the end of their group, off if they start off, and the tree at the top', () => {
        expect(normalizeHomeCards({ order: ['today', 'phase'], hidden: [] }))
            .toEqual({ order: ['tree', 'today', 'phase', 'training', 'water', 'sauna', 'stress', 'caffeine', 'activity', 'steps', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking'], hidden: ['water', 'sauna', 'stress', 'caffeine', 'activity', 'steps', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking'], compact: ['training'], active: [] });
    });

    it('shows the sauna card after the water for whoever had sauna days on the water card (#433)', () => {
        const stored = { order: ['water', 'today', 'phase', 'stress', 'caffeine', 'activity'], hidden: ['stress'], compact: ['water'] };
        const moved = normalizeHomeCards(stored, { hadSaunaDays: true });
        expect(moved.order.slice(0, 6)).toEqual(['tree', 'today', 'phase', 'training', 'water', 'sauna']);
        expect(moved.hidden).toEqual(['stress', 'steps', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking']);
        expect(moved.compact).toEqual(['water', 'sauna', 'training']);
        // Without the water card there were none to see, and a card once known stays as it is.
        expect(normalizeHomeCards({ ...stored, hidden: ['water'] }, { hadSaunaDays: true }).hidden).toContain('sauna');
        expect(normalizeHomeCards({ order: ['water', 'sauna'], hidden: ['sauna'] }, { hadSaunaDays: true }).hidden).toContain('sauna');
    });
});

describe('the former card of the weight (#611)', () => {
    const OTHERS_OFF = ['water', 'sauna', 'stress', 'caffeine', 'activity', 'steps', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking'];
    const read = (order: string[], hidden: string[], compact: string[] = []) => normalizeHomeCards({ order, hidden: [...hidden, ...OTHERS_OFF], compact, active: [] });

    it('is gone, and the other cards keep their order', () => {
        const cards = read(['today', 'phase', 'weight', 'training', 'tree', ...OTHERS_OFF], []);
        expect(cards.order.slice(0, 5)).toEqual(['today', 'phase', 'training', 'tree', 'water']);
        expect(cards.hidden).toEqual(OTHERS_OFF);
    });

    it('brings back the goal phase for whoever showed only the weight, large or small', () => {
        for (const compact of [[], ['weight']]) {
            const cards = read(['today', 'weight', 'phase', 'training', 'tree', ...OTHERS_OFF], ['phase', 'tree'], compact);
            expect(cards.hidden).toEqual(['tree', ...OTHERS_OFF]);
            expect(cards.order.slice(0, 4)).toEqual(['today', 'phase', 'training', 'tree']);
            expect(cards).not.toHaveProperty('compact');
        }
    });

    it('leaves the goal phase off for whoever showed neither, and once the user switched the new card off', () => {
        expect(read(['today', 'weight', 'phase', 'training', 'tree', ...OTHERS_OFF], ['phase', 'weight']).hidden).toContain('phase');
        const before = read(['today', 'weight', 'phase', 'training', 'tree', ...OTHERS_OFF], ['phase']);
        const switchedOff = withHomeCardSize(before, 'phase', 'off');
        expect(normalizeHomeCards(JSON.parse(JSON.stringify(switchedOff))).hidden).toContain('phase');
    });
});

describe('small tiles (#331)', () => {
    it('keeps the cards stored as tiles, but not one that has none', () => {
        const stored = { order: ['phase', 'today', 'water', 'stress'], hidden: [] };
        expect(normalizeHomeCards({ ...stored, compact: ['water', 'phase', 'radio'] }).compact).toEqual(['water', 'training']);
        expect(normalizeHomeCards({ ...stored, order: [...stored.order, 'training'] })).not.toHaveProperty('compact');
    });

    it('puts two tiles that follow each other side by side', () => {
        expect(homeCardRows({ order: ['water', 'stress', 'heart', 'phase', 'today'], hidden: [], compact: ['water', 'stress', 'heart', 'today'] }))
            .toEqual([['water', 'stress'], ['heart'], ['phase'], ['today']]);
        expect(homeCardRows({ order: ['water', 'phase', 'stress', 'heart', 'today'], hidden: ['phase'], compact: ['water', 'stress'] }))
            .toEqual([['water', 'stress'], ['heart'], ['today']]);
    });
});

describe('main, active and passive cards (#565)', () => {
    const everyCard = DEFAULT_HOME_CARDS.order;
    const cards: HomeCards = { order: ['phase', 'today', 'water', 'heart', 'steps', 'sauna', 'sleep'], hidden: ['sauna'], compact: ['steps'], active: ['water'] };

    it('lets every shown card go on as it worked before there was a choice', () => {
        expect(normalizeHomeCards({ order: everyCard, hidden: [] }).active).toEqual(['water', 'sauna', 'steps', 'sleep']);
        expect(normalizeHomeCards({ order: everyCard, hidden: [] }, { waterOnlyShown: true, hasSaunaWeekdays: true }).active).toEqual(['steps', 'sleep']);
        expect(normalizeHomeCards({ order: everyCard, hidden: ['water', 'steps'] }).active).toEqual(['sauna', 'sleep']);
    });

    it('keeps the choice once made, whatever older settings say', () => {
        expect(normalizeHomeCards({ order: everyCard, hidden: [], active: [] }).active).toEqual([]);
        expect(normalizeHomeCards({ order: everyCard, hidden: [], active: ['water', 'heart', 'radio'] }, { waterOnlyShown: true }).active).toEqual(['water']);
    });

    it('always shows an active card, small when it was off', () => {
        const read = normalizeHomeCards({ order: everyCard, hidden: ['water', 'heart'], active: ['water'] });
        expect(read.hidden).toEqual(['heart']);
        expect(read.compact).toEqual(['water']);
    });

    it('lets a main card be switched off', () => {
        expect(normalizeHomeCards({ order: everyCard, hidden: ['today', 'training', 'tree'], active: [] }).hidden).toEqual(['tree', 'today', 'training']);
    });

    it('puts the groups one after the other, however they were mixed before', () => {
        const mixed = ['caffeine', 'training', 'steps', 'heart', 'phase', 'water', 'today', 'tree'];
        expect(normalizeHomeCards({ order: mixed, hidden: [], active: ['water', 'steps'] }).order.slice(0, 8))
            .toEqual(['training', 'phase', 'today', 'tree', 'steps', 'water', 'caffeine', 'heart']);
    });

    it('knows the group and the size of each card', () => {
        expect((['today', 'training', 'water', 'steps', 'caffeine', 'phase'] as const).map(card => homeCardGroup(cards, card)))
            .toEqual(['main', 'main', 'active', 'passive', 'passive', 'main']);
        expect((['sauna', 'steps', 'water'] as const).map(card => homeCardSize(cards, card))).toEqual(['off', 'compact', 'full']);
    });

    it('changes the size, and shows a card again that becomes active', () => {
        expect(homeCardSize(withHomeCardSize(cards, 'heart', 'compact'), 'heart')).toBe('compact');
        // Switched off it keeps its last size.
        const off = withHomeCardSize(cards, 'steps', 'off');
        expect(off).toMatchObject({ hidden: ['sauna', 'steps'], compact: ['steps'] });
        expect(withHomeCardGroup(cards, 'sauna', 'active')).toEqual({
            order: ['phase', 'today', 'water', 'sauna', 'heart', 'steps', 'sleep'], hidden: [], compact: ['steps', 'sauna'], active: ['water', 'sauna'],
        });
        expect(withHomeCardGroup(cards, 'water', 'passive')).toEqual({ ...cards, active: [] });
    });

    it('sorts within a group', () => {
        // Passive: weight, steps, sauna, sleep.
        expect(movedInGroup(cards, 'sleep', 1).order).toEqual(['phase', 'today', 'water', 'heart', 'sleep', 'steps', 'sauna']);
        expect(movedInGroup(cards, 'phase', 1).order).toEqual(['today', 'phase', 'water', 'heart', 'steps', 'sauna', 'sleep']);
        expect(movedInGroup(cards, 'phase', 0).order).toEqual(cards.order);
        expect(movedInGroup(cards, 'phase', 9).order).toEqual(cards.order);
    });

    it('moves a card on Start past the next one shown, but not out of its group', () => {
        expect(neighbourOnStart(cards, 'sleep', -1)).toBe('steps');
        expect(movedOnStart(cards, 'sleep', -1).order).toEqual(['phase', 'today', 'water', 'heart', 'sleep', 'steps', 'sauna']);
        expect(movedOnStart(cards, 'water', 1).order).toEqual(cards.order);
        expect(movedOnStart(cards, 'heart', -1).order).toEqual(cards.order);
        expect(neighbourOnStart(cards, 'sauna', 1)).toBeNull();
    });

    it('gives a passive card with a choice no size of its own, and a small one once it is active (#612)', () => {
        const passive = { ...DEFAULT_HOME_CARDS, hidden: ['steps' as const], compact: ['water' as const], active: [] };
        expect(homeCardSizes(passive, 'water')).toEqual(['off', 'full']);
        expect(chosenHomeCardSize(passive, 'water')).toBe('full');
        expect(chosenHomeCardSize(passive, 'steps')).toBe('off');
        expect(withHomeCardSize(passive, 'steps', 'full')).toMatchObject({ hidden: [], compact: ['water', 'steps'] });
        const active = { ...passive, active: ['water' as const] };
        expect(homeCardSizes(active, 'water')).toEqual(['compact', 'full']);
        expect(chosenHomeCardSize(active, 'water')).toBe('compact');
        expect(homeCardSizes(active, 'caffeine')).toEqual(['off', 'compact', 'full']);
        expect(homeCardSizes(active, 'phase')).toEqual(['off', 'full']);
    });
});
