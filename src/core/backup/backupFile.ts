/**
 * The backup file: what goes into it, what it is called, and whether a file
 * picked for a restore is one. Free of React and of any platform API, so it is
 * plain to test; writing, sharing and picking files is shareBackupFile's and
 * pickBackupFile's job.
 */
import type { BackupContents } from '@core/storage/types';
import { toLocalISODate } from '@core/utils/dates';

/** Marks a file as one of this app's backups. Still the app's first name, so older backups stay valid (ADR 0039). */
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
 * @returns The file name, e.g. 'khaya-backup-2026-12-13.json', and the file's text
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
    return { fileName: `khaya-backup-${toLocalISODate(now)}.json`, json: JSON.stringify(file, null, 2) };
};

/** Why a file cannot be restored. */
export type BackupProblem = 'unreadable' | 'notABackup' | 'newerVersion' | 'otherPlatform';

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

// The data part has the shape one of the two backends wrote.
const isBackupContents = (value: unknown): value is BackupContents => {
    if (!isRecord(value)) return false;
    if (value.platform === 'native') {
        return isRecord(value.tables)
            && Object.values(value.tables).every(rows => Array.isArray(rows) && rows.every(isRecord));
    }
    if (value.platform === 'web') {
        return isRecord(value.entries) && Object.values(value.entries).every(entry => typeof entry === 'string');
    }
    return false;
};

/**
 * Reads a backup file and checks that this install can restore it.
 * @param json - The file's text
 * @param platform - The platform restoring it: a backup restores only where it was made
 * @returns The backup, or why it cannot be restored
 */
export const parseBackupFile = (
    json: string,
    platform: BackupContents['platform'],
): { backup: BackupFile } | { problem: BackupProblem } => {
    let parsed: unknown;
    try {
        parsed = JSON.parse(json);
    } catch {
        return { problem: 'unreadable' };
    }
    if (!isRecord(parsed) || parsed.app !== BACKUP_APP_ID || typeof parsed.formatVersion !== 'number') {
        return { problem: 'notABackup' };
    }
    if (parsed.formatVersion > BACKUP_FORMAT_VERSION) return { problem: 'newerVersion' };
    if (!isBackupContents(parsed.contents)) return { problem: 'notABackup' };
    if (parsed.contents.platform !== platform) return { problem: 'otherPlatform' };
    return {
        backup: {
            app: BACKUP_APP_ID,
            formatVersion: parsed.formatVersion,
            createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : '',
            appVersion: typeof parsed.appVersion === 'string' ? parsed.appVersion : '',
            contents: parsed.contents,
        },
    };
};
