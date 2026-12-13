import { BACKUP_APP_ID, BACKUP_FORMAT_VERSION, prepareBackup } from './backupFile';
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
