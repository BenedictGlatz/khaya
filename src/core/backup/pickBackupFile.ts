/**
 * Lets the user choose a backup file and reads it: the system file picker on
 * iOS and Android (Files, iCloud Drive, Downloads, …), the browser's file
 * dialog on web.
 */
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

/**
 * Opens the file picker and reads the chosen file as text.
 * Any file type can be picked, since some file providers do not report a
 * .json file as JSON; parseBackupFile decides whether it is a backup.
 * @returns The file's text, or null when the user cancelled
 */
export const pickBackupFile = async (): Promise<string | null> => {
    const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
    if (result.canceled) return null;
    const asset = result.assets[0];
    if (!asset) return null;
    // On web the browser hands over the file itself; on a device, a copy in the app's cache.
    if (asset.file) return asset.file.text();
    return new File(asset.uri).text();
};
