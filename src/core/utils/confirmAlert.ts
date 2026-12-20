import { Platform, Alert } from 'react-native';
import i18n from '@i18n/i18n';

/** The picture above a dialog's title, named by what it says. */
export type AlertIcon = 'check' | 'trash' | 'warning' | 'offline' | 'cloud' | 'phase';

/** How a question or message looks in the app's own dialog. */
export interface AlertOptions {
    /** Something is lost for good: a red icon and a red confirm button. Questions default to it. */
    danger?: boolean;
    /** The icon above the title; none when left out. */
    icon?: AlertIcon;
}

/** A question (with `onConfirm`) or a message, as handed to the app's dialog. */
export interface AlertRequest {
    title: string;
    message: string;
    /** Set for a question: what confirming does. */
    onConfirm?: () => void;
    /** Text of the confirm button of a question. */
    confirmLabel?: string;
    danger: boolean;
    icon?: AlertIcon;
}

/** Shows a question or message in the app's own dialog. */
export type AlertPresenter = (request: AlertRequest) => void;

// The app's dialog host, once it is mounted (@shared/AlertHost). Until then, and
// in tests that render a single component, the platform's own dialog is used.
let presenter: AlertPresenter | null = null;

/**
 * Hands questions and messages to the app's own dialog from now on, or back
 * to the platform's dialog.
 * @param next - The presenter, or null to go back to the platform's dialog
 */
export const setAlertPresenter = (next: AlertPresenter | null): void => {
    presenter = next;
};

/**
 * Asks the user to confirm. Shown in the app's own dialog when its host is
 * mounted; otherwise window.confirm() on web (where Alert.alert with buttons
 * does nothing) and Alert.alert() on native, with translated button labels.
 * @param title - Dialog title
 * @param message - Dialog message body
 * @param onConfirm - Callback invoked when the user confirms
 * @param confirmLabel - Text of the confirming button; "Delete" when left out
 * @param options - The dialog's icon, and whether it is about a loss (the default)
 */
export const confirmAlert = (title: string, message: string, onConfirm: () => void, confirmLabel?: string, options: AlertOptions = {}): void => {
    const label = confirmLabel ?? i18n.t('common:delete');
    const danger = options.danger ?? true;
    if (presenter) {
        presenter({ title, message, onConfirm, confirmLabel: label, danger, icon: options.icon });
    } else if (Platform.OS === 'web') {
        if (window.confirm(`${title}\n\n${message}`)) {
            onConfirm();
        }
    } else {
        Alert.alert(title, message, [
            { text: i18n.t('common:cancel'), style: 'cancel' },
            { text: label, style: danger ? 'destructive' : 'default', onPress: onConfirm },
        ]);
    }
};

/**
 * Shows a message with a single OK button. Shown in the app's own dialog when
 * its host is mounted; otherwise window.alert() on web, where react-native-web's
 * Alert.alert does nothing, and Alert.alert() on native.
 * @param title - Dialog title
 * @param message - Dialog message body
 * @param icon - The icon above the title; none when left out
 */
export const messageAlert = (title: string, message: string, icon?: AlertIcon): void => {
    if (presenter) {
        presenter({ title, message, danger: false, icon });
    } else if (Platform.OS === 'web') {
        window.alert(`${title}\n\n${message}`);
    } else {
        Alert.alert(title, message);
    }
};
