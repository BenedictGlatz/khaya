/**
 * @jest-environment node
 */
import { createTestSigner } from './accessToken.test-helper';
import { listImportedSleep, MAX_SAMPLES, parseSleepBody, receiveHealthSleep } from './healthSleep';
import { hashImportKey } from './importKeys';
import { ensureSchema } from './schema';
import { sqliteD1 } from './sqliteD1.test-helper';

const NOW = Date.parse('2026-12-28T12:00:00Z');
const START = '2026-12-19T23:10:00+01:00';
const END = '2026-12-20T06:50:00+01:00';

describe('parseSleepBody', () => {
    it('reads samples as lists or as one line each, with or without the kinds', () => {
        const samples = [
            { start: { text: START, ms: Date.parse(START) }, end: { text: END, ms: Date.parse(END) }, kind: 'REM' },
            { start: { text: END, ms: Date.parse(END) }, end: { text: END, ms: Date.parse(END) }, kind: 'Wach' },
        ];
        expect(parseSleepBody({ start: [START, END], end: [END, END], kind: ['REM', 'Wach'] }, NOW)).toEqual(samples);
        expect(parseSleepBody({ start: `${START}\n${END}\n`, end: `${END}\n${END}`, kind: 'REM\nWach' }, NOW)).toEqual(samples);
        expect(parseSleepBody({ start: START, end: END }, NOW)).toEqual([{ start: samples[0]?.start, end: samples[0]?.end }]);
        // An offset without a colon means the same.
        expect(parseSleepBody({ start: '2026-12-19T23:10:00+0100', end: END }, NOW)).toMatchObject([{ start: { ms: Date.parse(START) } }]);
    });

    it.each([
        [[], 'body-not-an-object'],
        [{}, 'start-invalid'],
        [{ start: [START, START], end: END }, 'starts-and-ends-differ'],
        [{ start: [START, START], end: [END, END], kind: 'REM' }, 'starts-and-kinds-differ'],
        [{ start: Array(MAX_SAMPLES + 1).fill(START), end: Array(MAX_SAMPLES + 1).fill(END) }, 'too-many-samples'],
        // In UTC it does not say what the user's clock showed.
        [{ start: '2026-12-19T22:10:00Z', end: END }, 'start-invalid'],
        [{ start: '2026-12-19', end: END }, 'start-invalid'],
        [{ start: '2026-02-30T23:00:00+01:00', end: END }, 'start-invalid'],
        [{ start: END, end: START }, 'end-invalid'],
        [{ start: '2026-12-18T06:00:00+01:00', end: END }, 'end-invalid'],
        [{ start: '2026-12-30T23:00:00+01:00', end: '2026-12-31T07:00:00+01:00' }, 'end-invalid'],
    ])('refuses %#', (body, error) => {
        expect(parseSleepBody(body, NOW)).toMatchObject({ error });
    });
});

describe('receiveHealthSleep', () => {
    const post = (body: unknown, key = 'the-key'): Request => new Request('https://x/api/shortcut/sleep', {
        method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    const database = async (): Promise<D1Database> => {
        const db = sqliteD1();
        await ensureSchema(db);
        await db.prepare('INSERT INTO import_keys (key_hash, user, created_at) VALUES (?, ?, ?)').bind(await hashImportKey('the-key'), 'me@example.org', 'now').run();
        return db;
    };
    const stored = async (db: D1Database): Promise<unknown[]> => {
        const { results } = await db.prepare('SELECT day, asleep, awake, minutes FROM health_sleep ORDER BY day').all();
        return results.map(row => Object.values(row));
    };
    // Nights as [start, end], such as ['19T23:10', '20T06:50'].
    const nights = (...times: [string, string][]) => ({
        start: times.map(([start]) => `2026-12-${start}:00+01:00`), end: times.map(([, end]) => `2026-12-${end}:00+01:00`), kind: times.map(() => 'Core'),
    });

    it('replaces a night with the newer version, but not the oldest one with a part of it', async () => {
        const db = await database();
        const send = async (body: unknown): Promise<number> => (await receiveHealthSleep(post(body), { DB: db })).status;
        expect(await send(nights(['18T23:00', '19T07:00'], ['19T23:10', '20T03:00']))).toBe(201);
        // The seven days now begin in the middle of the first night; the second one went on.
        const later = nights(['19T02:00', '19T07:00'], ['19T23:10', '20T06:50']);
        expect(await send(later)).toBe(201);
        expect(await send(later)).toBe(200);
        expect(await stored(db)).toEqual([['2026-12-19', '23:00', '07:00', 480], ['2026-12-20', '23:10', '06:50', 460]]);
    });

    it('lets a first night grow while it is the only one', async () => {
        const db = await database();
        await receiveHealthSleep(post(nights(['19T23:10', '20T03:00'])), { DB: db });
        await receiveHealthSleep(post(nights(['19T23:10', '20T06:50'])), { DB: db });
        expect(await stored(db)).toEqual([['2026-12-20', '23:10', '06:50', 460]]);
    });

    it('answers with no nights when there was only time in bed', async () => {
        const response = await receiveHealthSleep(post({ start: START, end: END, kind: 'In Bed' }), { DB: await database() });
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ stored: false, nights: [] });
    });

    it('refuses a missing database, an unknown key and a bad body', async () => {
        const db = await database();
        expect((await receiveHealthSleep(post({}), {})).status).toBe(503);
        expect((await receiveHealthSleep(post({ start: START, end: END }, 'wrong'), { DB: db })).status).toBe(401);
        expect((await receiveHealthSleep(post('sleep'), { DB: db })).status).toBe(400);
        expect((await receiveHealthSleep(post({ start: START }), { DB: db })).status).toBe(400);
        expect(await stored(db)).toEqual([]);
    });
});

describe('listImportedSleep', () => {
    it('needs the setup and a login', async () => {
        const request = new Request('https://x/api/imported-sleep');
        expect((await listImportedSleep(request, {})).status).toBe(503);
        const env = { DB: sqliteD1(), ACCESS_AUD: 'aud', ACCESS_TEAM_DOMAIN: 'team' };
        expect((await listImportedSleep(request, env, async () => [])).status).toBe(401);
    });

    it('gives the signed-in user their own nights, the newest first', async () => {
        const { signToken, keys } = await createTestSigner();
        const team = 'team.cloudflareaccess.com';
        const env = { DB: sqliteD1(), ACCESS_AUD: 'aud', ACCESS_TEAM_DOMAIN: team };
        await ensureSchema(env.DB);
        for (const [user, day, minutes] of [['me@example.org', '2026-12-20', 431], ['me@example.org', '2026-12-21', null], ['you@example.org', '2026-12-21', 7]]) {
            await env.DB.prepare('INSERT INTO health_sleep (user, day, asleep, awake, minutes, span, received_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
                .bind(user, day, '23:10', '06:50', minutes, 460, 'now').run();
        }
        const token = await signToken({ iss: `https://${team}`, aud: ['aud'], email: 'me@example.org', exp: Math.floor(Date.now() / 1000) + 600 });
        const response = await listImportedSleep(new Request('https://x/api/imported-sleep', { headers: { 'Cf-Access-Jwt-Assertion': token } }), env, keys);
        const night = { asleep: '23:10', awake: '06:50' };
        expect(await response.json()).toEqual({ nights: [{ date: '2026-12-21', ...night }, { date: '2026-12-20', ...night, minutes: 431 }] });
    });
});
