import { APP_VERSION, versionLabel } from './appVersion';

describe('versionLabel', () => {
    it('adds the short commit of the build', () => {
        expect(versionLabel('3329df63a75f18d54c82f548a292d802ce25a6bf')).toBe(`${APP_VERSION} (3329df6)`);
    });

    it('is the bare version without a build', () => {
        expect(versionLabel(undefined)).toBe(APP_VERSION);
        expect(versionLabel('')).toBe(APP_VERSION);
    });
});
