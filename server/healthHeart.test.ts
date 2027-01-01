/**
 * @jest-environment node
 */
import { createTestSigner } from './accessToken.test-helper';
import { listImportedHeart, nightPulse, parseHeartBody, receiveHealthHeart } from './healthHeart';
import { hashImportKey } from './importKeys';
import { ensureSchema } from './schema';
import { sqliteD1 } from './sqliteD1.test-helper';

const NOW = Date.parse('2026-12-28T12:00:00Z');
const at = (time: string): string => `2026-12-28T${time}:00+01:00`;

describe('parseHeartBody', () => {
    it('puts single samples together by the hour, and keeps the newest estimate of a day', () => {
        expect(parseHeartBody({ pulse: '55 count/min\n58,4 count/min\n61', start: [at('02:05'), at('02:50'), at('03:00')].join('\n') }, NOW))
            .toEqual({ hours: [{ hour: '2026-12-28T02', pulse: 56.7 }, { hour: '2026-12-28T03', pulse: 61 }], cardio: [] });
        expect(parseHeartBody({ cardio: [44.2, 43.9], cardioStart: [at('18:00'), at('09:00')] }, NOW)).toEqual({ hours: [], cardio: [{ date: '2026-12-28', value: 44.2 }] });
    });

    it.each([
        [null, 'body-not-an-object'],
        [{}, 'pulse-invalid'],
        [{ pulse: 'low', start: at('02:00') }, 'pulse-invalid'],
        [{ pulse: 300, start: at('02:00') }, 'pulse-invalid'],
        [{ pulse: [55, 56], start: at('02:00') }, 'pulse-and-start-differ'],
        // In UTC it does not say which hour it was for the user.
        [{ pulse: 55, start: '2026-12-28T02:00:00Z' }, 'start-invalid'],
        [{ pulse: 55, start: '2027-01-28T02:00:00+01:00' }, 'start-invalid'],
        [{ cardio: 400, cardioStart: at('02:00') }, 'cardio-invalid'],
        [{ cardio: 44 }, 'cardio-and-cardioStart-differ'],
        [{ pulse: Array<number>(10001).fill(55), start: Array<string>(10001).fill(at('02:00')) }, 'too-many-samples'],
    ])('refuses %j', (body, error) => {
        expect(parseHeartBody(body, NOW)).toMatchObject({ error });
    });
});

describe('nightPulse', () => {
    const hours = new Map([['2026-12-27T23', 70], ['2026-12-28T00', 60], ['2026-12-28T01', 54], ['2026-12-28T05', 54], ['2026-12-28T06', 90]]);

    it('goes by the hours slept through, before midnight and after', () => {
        // Asleep at 23:10 and awake at 06:50: neither the hour of falling asleep nor that of waking up.
        expect(nightPulse({ date: '2026-12-28', asleep: '23:10', awake: '06:50' }, hours)).toBe(56);
        expect(nightPulse({ date: '2026-12-28', asleep: '23:00', awake: '06:00' }, hours)).toBe(60);
        expect(nightPulse({ date: '2026-12-28', asleep: '00:30', awake: '06:00' }, hours)).toBe(54);
    });

    it('says nothing with too few hours', () => {
        expect(nightPulse({ date: '2026-12-28', asleep: '04:30', awake: '06:50' }, hours)).toBeNull();
    });
});

describe('the heart on the server', () => {
    const post = (body: unknown, key = 'the-key'): Request => new Request('https://x/api/shortcut/heart', {
        method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    const team = 'team.cloudflareaccess.com';
    const database = async (): Promise<D1Database> => {
        const db = sqliteD1();
        await ensureSchema(db);
        for (const [key, user] of [['the-key', 'me@example.org'], ['other-key', 'you@example.org']] as const) {
            await db.prepare('INSERT INTO import_keys (key_hash, user, created_at) VALUES (?, ?, ?)').bind(await hashImportKey(key), user, 'now').run();
        }
        return db;
    };

    it('stores the newest values and gives each user their own nights, whichever Shortcut ran first', async () => {
        const db = await database();
        const send = async (body: unknown, key?: string): Promise<number> => (await receiveHealthHeart(post(body, key), { DB: db })).status;
        const body = { pulse: [58, 54, 56], start: [at('01:00'), at('02:00'), at('03:00')], cardio: 44, cardioStart: '2026-12-26T17:00:00+01:00' };
        expect(await send(body)).toBe(201);
        expect(await send(body)).toBe(200);
        expect(await send({ ...body, pulse: [58, 54, 53] })).toBe(201);
        expect(await send({ pulse: [90, 90], start: [at('01:00'), at('02:00')] }, 'other-key')).toBe(201);

        const { signToken, keys } = await createTestSigner();
        const env = { DB: db, ACCESS_AUD: 'aud', ACCESS_TEAM_DOMAIN: team };
        const token = await signToken({ iss: `https://${team}`, aud: ['aud'], email: 'me@example.org', exp: Math.floor(Date.now() / 1000) + 600 });
        const list = async (): Promise<unknown> =>
            (await listImportedHeart(new Request('https://x/api/imported-heart', { headers: { 'Cf-Access-Jwt-Assertion': token } }), env, keys)).json();
        // Without the night nobody knows which hours were slept.
        expect(await list()).toEqual({ days: [{ date: '2026-12-26', cardio: 44 }] });
        await db.prepare('INSERT INTO health_sleep (user, day, asleep, awake, minutes, span, received_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
            .bind('me@example.org', '2026-12-28', '00:40', '04:10', 200, 210, 'now').run();
        expect(await list()).toEqual({ days: [{ date: '2026-12-28', pulse: 55 }, { date: '2026-12-26', cardio: 44 }] });
    });

    it('refuses a missing setup, an unknown key, a bad body and a missing login', async () => {
        const db = await database();
        expect((await receiveHealthHeart(post({}), {})).status).toBe(503);
        expect((await receiveHealthHeart(post({ pulse: 55, start: at('02:00') }, 'wrong'), { DB: db })).status).toBe(401);
        expect((await receiveHealthHeart(post('heart'), { DB: db })).status).toBe(400);
        expect((await receiveHealthHeart(post({}), { DB: db })).status).toBe(400);
        const request = new Request('https://x/api/imported-heart');
        expect((await listImportedHeart(request, {})).status).toBe(503);
        expect((await listImportedHeart(request, { DB: db, ACCESS_AUD: 'aud', ACCESS_TEAM_DOMAIN: team }, async () => [])).status).toBe(401);
    });
});
