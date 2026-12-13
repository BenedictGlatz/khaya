import { matchesSearch } from './search';

describe('matchesSearch', () => {
    it('matches everything while the field is empty', () => {
        expect(matchesSearch('Oats', '')).toBe(true);
        expect(matchesSearch('Oats', '   ')).toBe(true);
    });

    it('ignores case and accents', () => {
        expect(matchesSearch('Äpfel', 'apfel')).toBe(true);
        expect(matchesSearch('Crème fraîche', 'CREME')).toBe(true);
    });

    it('needs every word, in any order and anywhere in the name', () => {
        expect(matchesSearch('Spaghetti Bolognese', 'bolo spag')).toBe(true);
        expect(matchesSearch('Spaghetti Bolognese', 'spag carbo')).toBe(false);
    });
});
