import { Platform, Alert } from 'react-native';

/**
 * Cross-platform confirm dialog.
 * Uses window.confirm() on web (where Alert.alert with buttons is unsupported)
 * and Alert.alert() on native platforms.
 * @param {string} title - Dialog title
 * @param {string} message - Dialog message body
 * @param {Function} onConfirm - Callback invoked when the user confirms
 */
export const confirmAlert = (title, message, onConfirm) => {
    if (Platform.OS === 'web') {
        if (window.confirm(`${title}\n\n${message}`)) {
            onConfirm();
        }
    } else {
        Alert.alert(title, message, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: onConfirm },
        ]);
    }
};
