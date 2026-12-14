/**
 * @jest-environment node
 */
import { createTestSigner } from './accessToken.test-helper';
import type { TestSigner } from './accessToken.test-helper';
import { fakeD1 } from './fakeD1.test-helper';
import { sqliteD1 } from './sqliteD1.test-helper';
import { handleSyncPull, handleSyncPush, parsePushBody, MAX_PUSH_RECORDS } from './sync';
import type { SyncRecordIn, SyncRecordOut } from './sync';

const TEAM = 'team.cloudflareaccess.com';
const AUD = 'aud-tag';
const URL_BASE = 'https://fit-fuel.example/api/sync';

let signer: TestSigner;

beforeAll(async () => {
    signer = await createTestSigner();
});

const tokenFor = (email: string): Promise<string> =>
    signer.signToken({ aud: [AUD], iss: `https://${TEAM}`, exp: Math.floor(Date.now() / 1000) + 600, email });

// A fresh database per test, so every test starts with no records.
let env: { DB: D1Database; ACCESS_AUD: string; ACCESS_TEAM_DOMAIN: string };
beforeEach(() => {
    env = { DB: sqliteD1(), ACCESS_AUD: AUD, ACCESS_TEAM_DOMAIN: TEAM };
});

const pull = async (email: string, since = 0): Promise<{ status: number; body: { user: string; records: SyncRecordOut[]; cursor: number; more: boolean } }> => {
    const request = new Request(`${URL_BASE}?since=${since}`, { headers: { 'Cf-Access-Jwt-Assertion': await tokenFor(email) } });
    const response = await handleSyncPull(request, env, signer.keys);
    return { status: response.status, body: await response.json() };
};

const push = async (email: string, records: unknown): Promise<{ status: number; body: { rejected: SyncRecordOut[] } }> => {
    const request = new Request(URL_BASE, {
        method: 'POST',
        headers: { 'Cf-Access-Jwt-Assertion': await tokenFor(email), 'Content-Type': 'application/json' },
        body: JSON.stringify({ records }),
    });
    const response = await handleSyncPush(request, env, signer.keys);
    return { status: response.status, body: await response.json() };
};

const record = (part: string, value: string | null, updatedAt: number, key = '@fit_fuel_ingredients'): SyncRecordIn =>
    ({ key, part, value, updatedAt });

describe('/api/sync', () => {
    it('needs the setup and a login', async () => {
        expect((await handleSyncPull(new Request(URL_BASE), {})).status).toBe(503);
        expect((await handleSyncPull(new Request(URL_BASE), env, signer.keys)).status).toBe(401);
        const { db } = fakeD1();
        const pushRequest = new Request(URL_BASE, { method: 'POST', body: '{}' });
        expect((await handleSyncPush(pushRequest, { ...env, DB: db }, signer.keys)).status).toBe(401);
    });

    it('starts empty, then returns what was pushed, with the user', async () => {
        const empty = await pull('me@example.org');
        expect(empty.status).toBe(200);
        expect(empty.body).toEqual({ user: 'me@example.org', records: [], cursor: 0, more: false });

        const pushed = await push('me@example.org', [record('1', '{"id":1,"name":"Oats"}', 1000), record('', '{"name":"Me"}', 1000, '@fit_fuel_user_profile')]);
        expect(pushed.status).toBe(200);
        expect(pushed.body.rejected).toEqual([]);

        const after = await pull('me@example.org');
        expect(after.body.records.map(({ key, part, value }) => [key, part, value])).toEqual([
            ['@fit_fuel_ingredients', '1', '{"id":1,"name":"Oats"}'],
            ['@fit_fuel_user_profile', '', '{"name":"Me"}'],
        ]);
        expect(after.body.cursor).toBe(2);
    });

    it('returns only what changed after the cursor', async () => {
        await push('me@example.org', [record('1', 'a', 1000), record('2', 'b', 1000)]);
        const first = await pull('me@example.org');
        await push('me@example.org', [record('2', 'b2', 2000)]);
        const next = await pull('me@example.org', first.body.cursor);
        expect(next.body.records.map(r => [r.part, r.value])).toEqual([['2', 'b2']]);
    });

    it('lets the newer change win and hands back the stored one that is newer', async () => {
        await push('me@example.org', [record('1', 'from the PC', 5000)]);
        const older = await push('me@example.org', [record('1', 'old phone edit', 4000)]);
        expect(older.body.rejected.map(r => [r.part, r.value, r.updatedAt])).toEqual([['1', 'from the PC', 5000]]);
        const newer = await push('me@example.org', [record('1', 'new phone edit', 6000)]);
        expect(newer.body.rejected).toEqual([]);
        expect((await pull('me@example.org')).body.records.map(r => r.value)).toEqual(['new phone edit']);
    });

    it('keeps a removed record as a tombstone', async () => {
        await push('me@example.org', [record('1', 'a', 1000)]);
        const first = await pull('me@example.org');
        await push('me@example.org', [record('1', null, 2000)]);
        const next = await pull('me@example.org', first.body.cursor);
        expect(next.body.records).toEqual([expect.objectContaining({ part: '1', value: null, updatedAt: 2000 })]);
    });

    it('keeps every user to their own data', async () => {
        await push('me@example.org', [record('1', 'mine', 1000)]);
        await push('friend@example.org', [record('1', 'theirs', 1000)]);
        expect((await pull('me@example.org')).body.records.map(r => r.value)).toEqual(['mine']);
        expect((await pull('friend@example.org')).body.records.map(r => r.value)).toEqual(['theirs']);
    });

    it('pulls in pages', async () => {
        const many = Array.from({ length: MAX_PUSH_RECORDS }, (_, index) => record(String(index), 'x', 1000));
        await push('me@example.org', many);
        await push('me@example.org', [record('extra', 'x', 1000)]);
        const first = await pull('me@example.org');
        expect(first.body.records).toHaveLength(500);
        expect(first.body.more).toBe(true);
        const second = await pull('me@example.org', first.body.cursor);
        expect(second.body.records.map(r => r.part)).toEqual(['extra']);
        expect(second.body.more).toBe(false);
    });

    it('refuses a bad cursor and bad records', async () => {
        const request = new Request(`${URL_BASE}?since=-1`, { headers: { 'Cf-Access-Jwt-Assertion': await tokenFor('me@example.org') } });
        expect((await handleSyncPull(request, env, signer.keys)).status).toBe(400);
        expect((await push('me@example.org', [record('1', 'x', 1000, '@app_theme')])).status).toBe(400);
    });
});

describe('parsePushBody', () => {
    it.each([
        ['no list', {}, 'records-missing'],
        ['a record twice', { records: [record('1', 'a', 1), record('1', 'b', 2)] }, 'record-twice'],
        ['a key outside the app data', { records: [record('1', 'a', 1, 'other')] }, 'record-invalid'],
        ['a missing time', { records: [{ key: '@fit_fuel_x', part: '', value: 'a' }] }, 'record-invalid'],
        ['too many records', { records: Array.from({ length: MAX_PUSH_RECORDS + 1 }, (_, i) => record(String(i), 'a', 1)) }, 'too-many-records'],
    ])('refuses %s', (_name, body, error) => {
        expect(parsePushBody(body)).toEqual({ ok: false, error });
    });

    it('accepts removed records', () => {
        expect(parsePushBody({ records: [record('1', null, 5)] })).toEqual({ ok: true, value: [record('1', null, 5)] });
    });
});
