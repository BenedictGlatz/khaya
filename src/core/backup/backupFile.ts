/**
 * The backup file: what goes into it and what it is called. Free of React and
 * of any platform API, so it is plain to test; writing and sharing the file
 * is shareBackupFile's job.
 */
import type { BackupContents } from '@core/storage/types';
import { toLocalISODate } from '@core/utils/dates';

/** Marks a file as one of this app's backups. */
export const BACKUP_APP_ID = 'fit-fuel-mobile';

/** Raised when the file layout changes in a way older app versions cannot read. */
export const BACKUP_FORMAT_VERSION = 1;

/** MIME type of a backup file. */
export const BACKUP_MIME_TYPE = 'application/json';

/** A backup file's contents. */
export interface BackupFile {
    app: typeof BACKUP_APP_ID;
    formatVersion: number;
    /** When the backup was made, as an ISO timestamp. */
    createdAt: string;
    /** The app version that made it, as in app.json. */
    appVersion: string;
    contents: BackupContents;
}

/** A backup ready to be written: its file name and its text. */
export interface PreparedBackup {
    fileName: string;
    json: string;
}

/**
 * Wraps the stored data into a backup file.
 * @param contents - Every piece of user data, as the backend returned it
 * @param now - The time the backup is made; also names the file
 * @param appVersion - The running app's version
 * @returns The file name, e.g. 'fitfuel-backup-2026-12-13.json', and the file's text
 */
export const prepareBackup = (contents: BackupContents, now: Date, appVersion: string): PreparedBackup => {
    const file: BackupFile = {
        app: BACKUP_APP_ID,
        formatVersion: BACKUP_FORMAT_VERSION,
        createdAt: now.toISOString(),
        appVersion,
        contents,
    };
    // Indented, so a person (or Claude) can read the file.
    return { fileName: `fitfuel-backup-${toLocalISODate(now)}.json`, json: JSON.stringify(file, null, 2) };
};
