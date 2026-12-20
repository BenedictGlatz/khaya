/**
 * @jest-environment node
 */
import { parseWeightBody, receiveHealthWeight } from './healthWeight';
import { hashImportKey } from './importKeys';
import { fakeD1 } from './fakeD1.test-helper';

const NOW = Date.parse('2026-12-13T12:00:00Z');

describe('parseWeightBody', () => {
    it('reads a number and an ISO date with offset', () => {
        expect(parseWeightBody({ kg: 82.43, date: '2026-12-13T07:12:00+01:00' }, NOW))
            .toEqual({ kg: 82.4, measuredAt: '2026-12-13T06:12:00.000Z' });
    });

    it('reads text with a decimal comma and a unit', () => {
        expect(parseWeightBody({ kg: '82,4 kg', date: '2026-12-13T07:12:00Z' }, NOW)).toMatchObject({ kg: 82.4 });
    });

    it('reads one-element lists, as "Find Health Samples" gives them', () => {
        expect(parseWeightBody({ kg: [82.4], date: ['2026-12-13T07:12:00Z'] }, NOW))
            .toEqual({ kg: 82.4, measuredAt: '2026-12-13T07:12:00.000Z' });
    });

    it('names the value it refused', () => {
        expect(parseWeightBody({ kg: [80, 81], date: '2026-12-13T07:12:00Z' }, NOW))
            .toEqual({ error: 'kg-invalid', received: [80, 81] });
    });

    it('reads the body fat measured with the weight, as a percentage or as Health\'s fraction (#319)', () => {
        const date = '2026-12-13T07:12:00Z';
        expect(parseWeightBody({ kg: 82.4, date, bodyFat: '18,46 %', bodyFatDate: date }, NOW)).toMatchObject({ bodyFat: 18.5 });
        expect(parseWeightBody({ kg: 82.4, date, bodyFat: [0.185] }, NOW)).toMatchObject({ bodyFat: 18.5 });
    });

    it('leaves out a body fat that is missing or was measured on another occasion', () => {
        const date = '2026-12-13T07:12:00Z';
        expect(parseWeightBody({ kg: 82.4, date, bodyFat: [] }, NOW)).toEqual({ kg: 82.4, measuredAt: '2026-12-13T07:12:00.000Z' });
        expect(parseWeightBody({ kg: 82.4, date, bodyFat: 18.5, bodyFatDate: '2026-12-10T07:00:00Z' }, NOW))
            .toEqual({ kg: 82.4, measuredAt: '2026-12-13T07:12:00.000Z' });
    });

    it.each([
        [{ kg: 80, date: '2026-12-13T07:12:00Z', bodyFat: 85 }, 'bodyFat-invalid'],
        [{ kg: 80, date: '2026-12-13T07:12:00Z', bodyFat: 18, bodyFatDate: 'today' }, 'bodyFatDate-invalid'],
        [{ kg: 5, date: '2026-12-13T07:12:00Z' }, 'kg-invalid'],
        [{ kg: 'heavy', date: '2026-12-13T07:12:00Z' }, 'kg-invalid'],
        [{ kg: 80, date: 'yesterday' }, 'date-invalid'],
        [{ kg: 80, date: '2027-02-01T00:00:00Z' }, 'date-invalid'],
        [null, 'body-not-an-object'],
    ])('refuses %j', (body, error) => {
        expect(parseWeightBody(body, NOW)).toMatchObject({ error });
    });
});

describe('receiveHealthWeight', () => {
    const post = (body: unknown, key = 'the-key'): Request => new Request('https://x/api/shortcut/weight', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });

    const database = async (changes: number) => {
        const knownHash = await hashImportKey('the-key');
        return fakeD1((sql, args) => {
            if (sql.startsWith('SELECT user FROM import_keys')) return args[0] === knownHash ? { user: 'me@example.org' } : null;
            if (sql.startsWith('INSERT OR IGNORE')) return { meta: { changes } };
            return null;
        });
    };

    it('answers 503 before the database exists', async () => {
        expect((await receiveHealthWeight(post({}), {})).status).toBe(503);
    });

    it('refuses an unknown key', async () => {
        const { db } = await database(1);
        expect((await receiveHealthWeight(post({ kg: 80, date: '2026-12-13T07:00:00Z' }, 'wrong'), { DB: db })).status).toBe(401);
    });

    it('stores a new weigh-in for the key owner', async () => {
        const { db, calls } = await database(1);
        const response = await receiveHealthWeight(post({ kg: 80.2, date: '2026-12-13T07:00:00Z' }), { DB: db });
        expect(response.status).toBe(201);
        const insert = calls.find(call => call.sql.startsWith('INSERT OR IGNORE'));
        expect(insert?.args.slice(0, 3)).toEqual(['me@example.org', '2026-12-13T07:00:00.000Z', 80.2]);
        expect(calls.some(call => call.sql.startsWith('INSERT OR REPLACE INTO health_body_fat'))).toBe(false);
    });

    it('stores the body fat under the weigh-in\'s time, also for a weigh-in it already has (#319)', async () => {
        const { db, calls } = await database(0);
        const response = await receiveHealthWeight(post({ kg: 80.2, date: '2026-12-13T07:00:00Z', bodyFat: 18.5 }), { DB: db });
        expect(response.status).toBe(200);
        const insert = calls.find(call => call.sql.startsWith('INSERT OR REPLACE INTO health_body_fat'));
        expect(insert?.args).toEqual(['me@example.org', '2026-12-13T07:00:00.000Z', 18.5]);
    });

    it('answers 200 for a measurement it already has, and 400 for a bad body', async () => {
        const { db } = await database(0);
        expect((await receiveHealthWeight(post({ kg: 80.2, date: '2026-12-13T07:00:00Z' }), { DB: db })).status).toBe(200);
        expect((await receiveHealthWeight(post({ kg: 1 }), { DB: db })).status).toBe(400);
    });
});
