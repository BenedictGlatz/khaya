import { createImportKey, importHealthWeights } from './healthImport';

describe('healthImport (native)', () => {
    it('imports nothing and has no key, since the server is out of reach', async () => {
        expect(await importHealthWeights()).toBe(0);
        expect(await createImportKey()).toEqual({ error: 'unavailable' });
    });
});
