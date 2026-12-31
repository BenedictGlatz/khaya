import { NO_ALCOHOL_NOTED, alcoholFactor, alcoholGrams, alcoholRisk, readAlcoholDay } from './alcohol';
import type { AlcoholDay, AlcoholDrink } from './alcohol';

const dayWith = (...drinks: AlcoholDrink[]): AlcoholDay => ({ drinks: drinks.map((drink, index) => ({ id: String(index), drink })), isNoneNoted: false });

describe('alcohol (#568)', () => {
    it('reads the drinks of a day, and a drink wins over the tick for none', () => {
        expect(readAlcoholDay(undefined)).toEqual(NO_ALCOHOL_NOTED);
        expect(readAlcoholDay({ alcoholNone: true })).toEqual({ drinks: [], isNoneNoted: true });
        expect(readAlcoholDay({ alcoholNone: true, alcoholDrinks: [{ id: 'a', drink: 'wine' }, { id: 'b', drink: 'milk' }, null] }))
            .toEqual({ drinks: [{ id: 'a', drink: 'wine' }], isNoneNoted: false });
    });

    it('adds up the alcohol, and names the risk of the week by the DGE', () => {
        // Two small beers are still low, as in its table; two large ones are not.
        expect(alcoholGrams([dayWith('beerSmall'), dayWith('beerSmall')])).toBe(26);
        expect([0, 26, 27, 81, 82].map(alcoholRisk)).toEqual(['none', 'low', 'moderate', 'moderate', 'high']);
    });

    it.each([
        ['nothing today after a heavy week', [dayWith('beerLarge', 'beerLarge', 'beerLarge', 'beerLarge'), dayWith()], 1],
        ['two small beers in the week', [dayWith('beerSmall'), dayWith('beerSmall')], 1],
        ['two large beers in the week', [dayWith('beerLarge'), dayWith('beerLarge')], 0.5],
        ['more than 81 g in the week', [dayWith('beerLarge', 'beerLarge', 'beerLarge', 'beerLarge'), dayWith('wine')], 0],
        ['five drinks on the day', [dayWith('wine', 'wine', 'wine', 'wine', 'wine')], 0],
        ['no day at all', [], 1],
    ])('leaves of the points: %s', (_name, week, factor) => {
        expect(alcoholFactor(week)).toBe(factor);
    });
});
