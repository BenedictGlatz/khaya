/**
 * Hands a finished backup to the user: on iOS and Android it is written to the
 * app's cache and offered through the share sheet (save to Files, send by mail,
 * AirDrop, …); on web the browser downloads it.
 */
import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { BACKUP_MIME_TYPE } from './backupFile';
import type { PreparedBackup } from './backupFile';

// The browser saves the file when a link to it with a download name is clicked.
const downloadInBrowser = ({ fileName, json }: PreparedBackup): void => {
    const url = URL.createObjectURL(new Blob([json], { type: BACKUP_MIME_TYPE }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
};

/**
 * Lets the user save or send the backup file.
 * @param backup - The file name and text from prepareBackup
 * @param dialogTitle - Title of the share sheet, where the platform shows one
 * @returns Resolves once the share sheet is closed or the download started;
 *   rejects when the file cannot be written or this device cannot share
 */
export const shareBackupFile = async (backup: PreparedBackup, dialogTitle: string): Promise<void> => {
    if (Platform.OS === 'web') {
        downloadInBrowser(backup);
        return;
    }
    if (!(await Sharing.isAvailableAsync())) {
        throw new Error('Sharing is not available on this device');
    }
    const file = new File(Paths.cache, backup.fileName);
    file.create({ overwrite: true });
    file.write(backup.json);
    await Sharing.shareAsync(file.uri, { mimeType: BACKUP_MIME_TYPE, UTI: 'public.json', dialogTitle });
};
