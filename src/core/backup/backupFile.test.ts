import { BACKUP_APP_ID, BACKUP_FORMAT_VERSION, parseBackupFile, prepareBackup } from './backupFile';
import type { BackupContents } from '@core/storage/types';

describe('prepareBackup', () => {
    const contents: BackupContents = { platform: 'native', tables: { dishes: [{ id: 7, name: 'Chili' }] } };
    // Midday, so the local date is the same in every time zone the tests run in.
    const now = new Date(2026, 11, 13, 12, 0, 0);

    it('names the file after the local date', () => {
        expect(prepareBackup(contents, now, '1.0.0').fileName).toBe('fitfuel-backup-2026-12-13.json');
    });

    it('wraps the data with what a restore needs to recognise it', () => {
        const parsed: unknown = JSON.parse(prepareBackup(contents, now, '1.0.0').json);
        expect(parsed).toEqual({
            app: BACKUP_APP_ID,
            formatVersion: BACKUP_FORMAT_VERSION,
            createdAt: now.toISOString(),
            appVersion: '1.0.0',
            contents,
        });
    });
});

describe('parseBackupFile', () => {
    const now = new Date(2026, 11, 13, 12, 0, 0);
    const nativeBackup = prepareBackup({ platform: 'native', tables: { dishes: [{ id: 7 }] } }, now, '1.0.0').json;
    // A backup file with one field replaced, to test what the parser rejects.
    const withField = (field: string, value: unknown): string =>
        JSON.stringify({ ...(JSON.parse(nativeBackup) as Record<string, unknown>), [field]: value });

    it('reads back what prepareBackup wrote', () => {
        expect(parseBackupFile(nativeBackup, 'native')).toEqual({
            backup: expect.objectContaining({ appVersion: '1.0.0', contents: { platform: 'native', tables: { dishes: [{ id: 7 }] } } }),
        });
    });

    it('accepts a web backup on web', () => {
        const webBackup = prepareBackup({ platform: 'web', entries: { '@fit_fuel_dishes': '[]' } }, now, '1.0.0').json;
        expect('backup' in parseBackupFile(webBackup, 'web')).toBe(true);
    });

    it.each([
        ['text that is not JSON', 'hello', 'unreadable'],
        ['JSON of another app', JSON.stringify({ app: 'other', formatVersion: 1 }), 'notABackup'],
        ['a backup without data', withField('contents', null), 'notABackup'],
        ['rows that are not objects', withField('contents', { platform: 'native', tables: { dishes: [1] } }), 'notABackup'],
        ['a newer format', withField('formatVersion', BACKUP_FORMAT_VERSION + 1), 'newerVersion'],
    ])('rejects %s', (_label, json, problem) => {
        expect(parseBackupFile(json, 'native')).toEqual({ problem });
    });

    it('rejects a backup from the other platform', () => {
        expect(parseBackupFile(nativeBackup, 'web')).toEqual({ problem: 'otherPlatform' });
    });
});
