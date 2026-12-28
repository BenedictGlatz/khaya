import { demandOf, demandedParts, withNextDemand } from './demands';

describe('tapping the muscles something demands', () => {
    it('goes from none to some, to strong and back to none, for all muscles of the part', () => {
        const some = withNextDemand({}, 'shoulders');
        expect(some).toEqual({ frontDelts: 'some', sideDelts: 'some', rearDelts: 'some' });
        const strong = withNextDemand(some, 'shoulders');
        expect(demandOf(strong, 'shoulders')).toBe('strong');
        expect(withNextDemand(strong, 'shoulders')).toEqual({});
    });

    it('leaves the other parts alone, and takes the calves for the other leg muscles', () => {
        expect(withNextDemand({ abs: 'strong' }, 'otherLegs')).toEqual({ abs: 'strong', calves: 'some' });
    });

    it('lists the strongly demanded parts first', () => {
        expect(demandedParts({ frontDelts: 'strong', sideDelts: 'some', abs: 'some', calves: 'strong' }).map(({ part, muscle, demand }) => [part, muscle, demand]))
            .toEqual([['shoulders', 'frontDelts', 'strong'], ['otherLegs', 'calves', 'strong'], ['abs', 'abs', 'some']]);
    });
});
