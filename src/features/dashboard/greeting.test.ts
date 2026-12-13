import { greetingKey } from './greeting';

describe('greetingKey', () => {
    it('changes at noon and at six', () => {
        expect(greetingKey(0)).toBe('goodMorning');
        expect(greetingKey(11)).toBe('goodMorning');
        expect(greetingKey(12)).toBe('goodAfternoon');
        expect(greetingKey(17)).toBe('goodAfternoon');
        expect(greetingKey(18)).toBe('goodEvening');
    });
});
