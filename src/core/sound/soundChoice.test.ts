import { tickSound, waterSound } from './soundChoice';

describe('tickSound', () => {
    it('climbs with every tick and ends with the chord', () => {
        const heard = [1, 2, 3, 4, 5, 6].map((ticked) => tickSound(ticked - 1, ticked, 6));
        expect(heard.map((choice) => choice?.sound)).toEqual(['tick', 'tick', 'tick', 'tick', 'tick', 'done']);
        const rates = heard.slice(0, 5).map((choice) => choice?.rate ?? 0);
        expect(rates[0]).toBe(1);
        expect([...rates].sort((one, other) => one - other)).toEqual(rates);
        expect(new Set(rates).size).toBe(5);
    });

    it('is a plain tick for a single thing, and a softer one for taking it back', () => {
        expect(tickSound(0, 1, 1)).toEqual({ sound: 'tick', rate: 1 });
        expect(tickSound(3, 2, 6)?.sound).toBe('untick');
        expect(tickSound(2, 2, 6)).toBeNull();
    });

    it('is the chord when all are ticked at once', () => expect(tickSound(1, 9, 9)?.sound).toBe('done'));
});

describe('waterSound', () => {
    it('gets higher the fuller the drop is', () => {
        const low = waterSound(0, 1, 10);
        const high = waterSound(7, 8, 10);
        expect(low?.sound).toBe('glass');
        expect(high?.rate ?? 0).toBeGreaterThan(low?.rate ?? 0);
    });

    it('celebrates the goal once, not every glass beyond it', () => {
        expect(waterSound(9, 10, 10)?.sound).toBe('water-goal');
        expect(waterSound(10, 11, 10)?.sound).toBe('glass');
        expect(waterSound(10, 9, 10)?.sound).toBe('glass-back');
        expect(waterSound(9, 10, 10, true)?.sound).toBe('water-goal');
    });

    it('only bubbles while it runs by itself', () => {
        expect(waterSound(3, 4, 10, true)?.sound).toBe('bubble');
        expect(waterSound(4, 3, 10, true)?.sound).toBe('bubble');
        expect(waterSound(0, 0, 10)).toBeNull();
    });
});
