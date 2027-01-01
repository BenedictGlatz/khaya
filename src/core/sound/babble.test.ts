import { syllablesOf } from './babble';

describe('syllablesOf (#559)', () => {
    it('sounds the same for the same sentence, and lasts a second at most', () => {
        const text = 'Ein Auge auf dein Protein, eins auf den Vorrat: Das Chili passt genau in deinen Abend hinein.';
        expect(syllablesOf(text)).toEqual(syllablesOf(text));
        expect(syllablesOf(text)).toHaveLength(6);
        expect(syllablesOf(text).at(-1)?.at).toBeLessThan(900);
    });

    it('rises at the end of a question and sinks at the end of a statement', () => {
        expect(syllablesOf('Ja?').at(-1)?.rate).toBeGreaterThan(1.2);
        expect(syllablesOf('Ja.').at(-1)?.rate).toBeLessThan(1.1);
    });

    it('is silent without letters', () => {
        expect(syllablesOf('…')).toEqual([]);
    });
});
