/**
 * @jest-environment node
 */
import { createImportKey, hashImportKey, newImportKey } from './importKeys';
import { listImportedWeights } from './importedWeights';
import { fakeD1 } from './fakeD1.test-helper';

describe('import keys', () => {
    it('makes long random keys and hashes them to hex', async () => {
        const first = newImportKey();
        expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
        expect(newImportKey()).not.toBe(first);
        expect(await hashImportKey('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    });

    it('needs the database and the login settings, and a login', async () => {
        const request = new Request('https://x/api/import-key', { method: 'POST' });
        expect((await createImportKey(request, {})).status).toBe(503);
        const { db } = fakeD1();
        const env = { DB: db, ACCESS_AUD: 'aud', ACCESS_TEAM_DOMAIN: 'team' };
        expect((await createImportKey(request, env, async () => [])).status).toBe(401);
        expect((await listImportedWeights(new Request('https://x/api/imported-weights'), env, async () => [])).status).toBe(401);
    });
});
