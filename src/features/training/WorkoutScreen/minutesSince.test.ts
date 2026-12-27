import { minutesSince } from './minutesSince';

describe('minutesSince', () => {
    it('counts whole minutes, and at least one', () => {
        expect(minutesSince('2026-12-23T18:00:00.000Z', new Date('2026-12-23T19:04:20.000Z'))).toBe(64);
        expect(minutesSince('2026-12-23T18:00:00.000Z', new Date('2026-12-23T18:00:05.000Z'))).toBe(1);
    });
});
