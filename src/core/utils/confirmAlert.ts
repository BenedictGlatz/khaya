import { Platform, Alert } from 'react-native';
import i18n from '@i18n/i18n';

/**
 * Cross-platform confirm dialog.
 * Uses window.confirm() on web (where Alert.alert with buttons is unsupported)
 * and Alert.alert() on native platforms, with translated button labels.
 * @param title - Dialog title
 * @param message - Dialog message body
 * @param onConfirm - Callback invoked when the user confirms
 * @param confirmLabel - Text of the confirming button on iOS and Android; "Delete" when left out
 */
export const confirmAlert = (title: string, message: string, onConfirm: () => void, confirmLabel?: string): void => {
    if (Platform.OS === 'web') {
        if (window.confirm(`${title}\n\n${message}`)) {
            onConfirm();
        }
    } else {
        Alert.alert(title, message, [
            { text: i18n.t('common:cancel'), style: 'cancel' },
            { text: confirmLabel ?? i18n.t('common:delete'), style: 'destructive', onPress: onConfirm },
        ]);
    }
};

/**
 * Cross-platform message with a single OK button.
 * Uses window.alert() on web, where react-native-web's Alert.alert does nothing,
 * and Alert.alert() on native platforms.
 * @param title - Dialog title
 * @param message - Dialog message body
 */
export const messageAlert = (title: string, message: string): void => {
    if (Platform.OS === 'web') {
        window.alert(`${title}\n\n${message}`);
    } else {
        Alert.alert(title, message);
    }
};
