/**
 * @jest-environment node
 */
import { createTestSigner } from './accessToken.test-helper';
import { listImportedSteps, parseStepsBody, receiveHealthSteps } from './healthSteps';
import { hashImportKey } from './importKeys';
import { ensureSchema } from './schema';
import { sqliteD1 } from './sqliteD1.test-helper';

const NOW = Date.parse('2026-12-28T12:00:00Z');

describe('parseStepsBody', () => {
    it.each([5234, 5233.7, '5234', '5.234', '5,234 steps', '5234,2 Schritte', '5.234,1', ['5234']])('reads the total %j', steps => {
        expect(parseStepsBody({ steps, date: '2026-12-28' }, NOW)).toEqual([{ date: '2026-12-28', steps: 5234 }]);
    });

    it('takes the day as the phone names it, not the one in UTC', () => {
        expect(parseStepsBody({ steps: 1, date: '2026-12-28T00:00:00+01:00' }, NOW)).toEqual([{ date: '2026-12-28', steps: 1 }]);
        // Already tomorrow on a phone far in the east.
        expect(parseStepsBody({ steps: 1, date: '2026-12-29T00:10:00+13:00' }, NOW)).toEqual([{ date: '2026-12-29', steps: 1 }]);
    });

    it('reads several days, as lists or as one line each', () => {
        const days = [{ date: '2026-12-27', steps: 9000 }, { date: '2026-12-28', steps: 0 }];
        expect(parseStepsBody({ steps: [9000, 0], date: ['2026-12-27', '2026-12-28'] }, NOW)).toEqual(days);
        expect(parseStepsBody({ steps: '9000\n0', date: '2026-12-27T00:00:00+01:00\n2026-12-28T00:00:00+01:00\n' }, NOW)).toEqual(days);
    });

    it.each([
        [null, 'body-not-an-object'],
        [{ steps: [], date: [] }, 'steps-invalid'],
        [{ steps: 'many', date: '2026-12-28' }, 'steps-invalid'],
        [{ steps: -5, date: '2026-12-28' }, 'steps-invalid'],
        [{ steps: 100001, date: '2026-12-28' }, 'steps-invalid'],
        [{ steps: 1 }, 'steps-and-dates-differ'],
        [{ steps: [1, 2], date: '2026-12-28' }, 'steps-and-dates-differ'],
        [{ steps: 1, date: 'today' }, 'date-invalid'],
        [{ steps: 1, date: '2026-02-30' }, 'date-invalid'],
        [{ steps: 1, date: '2026-12-31' }, 'date-invalid'],
        // In UTC it does not say which day it was for the user.
        [{ steps: 1, date: '2026-12-27T23:00:00Z' }, 'date-invalid'],
        // Samples that were not grouped by day.
        [{ steps: [300, 200], date: ['2026-12-28T08:00:00+01:00', '2026-12-28T09:00:00+01:00'] }, 'day-sent-twice'],
        [{ steps: Array<number>(32).fill(1), date: Array<string>(32).fill('2026-12-28') }, 'too-many-days'],
    ])('refuses %j', (body, error) => {
        expect(parseStepsBody(body, NOW)).toMatchObject({ error });
    });
});

describe('receiveHealthSteps', () => {
    const post = (body: unknown, key = 'the-key'): Request => new Request('https://x/api/shortcut/steps', {
        method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    const database = async (): Promise<D1Database> => {
        const db = sqliteD1();
        await ensureSchema(db);
        for (const [key, user] of [['the-key', 'me@example.org'], ['other-key', 'you@example.org']] as const) {
            await db.prepare('INSERT INTO import_keys (key_hash, user, created_at) VALUES (?, ?, ?)').bind(await hashImportKey(key), user, 'now').run();
        }
        return db;
    };
    const stored = async (db: D1Database): Promise<unknown[]> => {
        const { results } = await db.prepare('SELECT user, day, steps FROM health_steps ORDER BY user, day').all();
        return results.map(row => Object.values(row));
    };

    it('replaces a day\'s total with the newer one, and keeps other days and users', async () => {
        const db = await database();
        const send = async (body: unknown, key?: string): Promise<number> => (await receiveHealthSteps(post(body, key), { DB: db })).status;
        expect(await send({ steps: [9000, 3000], date: ['2026-12-20', '2026-12-21'] })).toBe(201);
        expect(await send({ steps: [9000, 5000], date: ['2026-12-20', '2026-12-21'] })).toBe(201);
        // The same again changes nothing.
        expect(await send({ steps: 5000, date: '2026-12-21' })).toBe(200);
        expect(await send({ steps: 70, date: '2026-12-21' }, 'other-key')).toBe(201);
        expect(await stored(db)).toEqual([['me@example.org', '2026-12-20', 9000], ['me@example.org', '2026-12-21', 5000], ['you@example.org', '2026-12-21', 70]]);
    });

    it('refuses a missing database, an unknown key and a bad body', async () => {
        const db = await database();
        expect((await receiveHealthSteps(post({}), {})).status).toBe(503);
        expect((await receiveHealthSteps(post({ steps: 1, date: '2026-12-21' }, 'wrong'), { DB: db })).status).toBe(401);
        expect((await receiveHealthSteps(post('steps'), { DB: db })).status).toBe(400);
        // One bad day, and none is stored.
        expect((await receiveHealthSteps(post({ steps: [1, 2], date: ['2026-12-20', 'today'] }), { DB: db })).status).toBe(400);
        expect(await stored(db)).toEqual([]);
    });
});

describe('listImportedSteps', () => {
    it('needs the setup and a login', async () => {
        const request = new Request('https://x/api/imported-steps');
        expect((await listImportedSteps(request, {})).status).toBe(503);
        const env = { DB: sqliteD1(), ACCESS_AUD: 'aud', ACCESS_TEAM_DOMAIN: 'team' };
        expect((await listImportedSteps(request, env, async () => [])).status).toBe(401);
    });

    it('gives the signed-in user their own days, the newest first', async () => {
        const { signToken, keys } = await createTestSigner();
        const team = 'team.cloudflareaccess.com';
        const env = { DB: sqliteD1(), ACCESS_AUD: 'aud', ACCESS_TEAM_DOMAIN: team };
        await ensureSchema(env.DB);
        for (const [user, day, steps] of [['me@example.org', '2026-12-20', 9000], ['me@example.org', '2026-12-21', 50], ['you@example.org', '2026-12-21', 7]]) {
            await env.DB.prepare('INSERT INTO health_steps (user, day, steps, received_at) VALUES (?, ?, ?, ?)').bind(user, day, steps, 'now').run();
        }
        const token = await signToken({ iss: `https://${team}`, aud: ['aud'], email: 'me@example.org', exp: Math.floor(Date.now() / 1000) + 600 });
        const response = await listImportedSteps(new Request('https://x/api/imported-steps', { headers: { 'Cf-Access-Jwt-Assertion': token } }), env, keys);
        expect(await response.json()).toEqual({ days: [{ date: '2026-12-21', steps: 50 }, { date: '2026-12-20', steps: 9000 }] });
    });
});
