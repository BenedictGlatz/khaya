import { exportAllData } from '@core/storage';
import { APP_VERSION } from '@core/constants/appVersion';
import { prepareBackup } from './backupFile';
import { shareBackupFile } from './shareBackupFile';

/**
 * Saves everything on this device as a backup file: through the share sheet on
 * iOS and Android, as a download on web.
 * @param title - The share sheet's title, already translated
 * @returns When the file was handed over; throws when the data could not be read or shared
 */
export const exportBackup = async (title: string): Promise<void> => {
    const contents = await exportAllData();
    if (!contents) throw new Error('The stored data could not be read');
    await shareBackupFile(prepareBackup(contents, new Date(), APP_VERSION), title);
};
