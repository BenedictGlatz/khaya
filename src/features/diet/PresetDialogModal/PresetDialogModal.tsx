/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import common from '@i18n/common.i18n';
import ConfirmModal from '@shared/ConfirmModal';
import Dialog from '@shared/Dialog';
import Button from '@shared/Button';
import { CheckIcon, TrashIcon } from '@shared/icons';
import { LoadIcon } from '@features/diet/DietIcons';

/** A message, or a question when it carries an action to confirm. */
export interface PresetDialog {
    title: string;
    message: string;
    /** Set for a question; the dialog then offers Cancel and the confirm button. */
    onConfirm?: () => void;
    /** Label of the confirm button, such as "Load". */
    confirmText?: string;
    /** What the question is about, which picks the icon: loading, deleting, or done. */
    kind: 'load' | 'delete' | 'done' | 'notice';
}

/** Props of {@link PresetDialogModal}. */
export interface PresetDialogModalProps {
    /** The dialog to show; null shows none. */
    dialog: PresetDialog | null;
    onDismiss: () => void;
}

/**
 * The messages and questions of the week presets (#243), on the shared dialog:
 * load this preset?, delete it?, saved. The preset sheet steps aside while one
 * shows, since two modals do not stack reliably on every platform.
 * @param props - Component props, see {@link PresetDialogModalProps}
 * @returns The dialog
 */
const PresetDialogModal = ({ dialog, onDismiss }: PresetDialogModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(common);
    const styles = createStyles(colors);
    const kind = dialog?.kind ?? 'notice';
    const danger = kind === 'delete';
    const iconColor = danger ? colors.errorText : colors.primaryText;
    let icon: ReactElement | undefined;
    if (kind === 'load') icon = <LoadIcon color={iconColor} size={24} />;
    else if (kind === 'delete') icon = <TrashIcon color={iconColor} size={24} />;
    else if (kind === 'done') icon = <CheckIcon color={iconColor} size={24} strokeWidth={2.6} />;

    if (dialog?.onConfirm) {
        return (
            <ConfirmModal
                visible
                title={dialog.title}
                message={dialog.message}
                icon={icon}
                danger={danger}
                confirmText={dialog.confirmText}
                onConfirm={dialog.onConfirm}
                onCancel={onDismiss}
                confirmTestID="preset-dialog-confirm"
            />
        );
    }

    return (
        <Dialog visible={dialog !== null} onClose={onDismiss} title={dialog?.title} icon={icon}>
            <Text style={styles.message}>{dialog?.message}</Text>
            <Button title={t('common:ok')} onPress={onDismiss} testID="preset-dialog-ok" />
        </Dialog>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    message: {
        ...TEXT.secondary,
        fontSize: 15,
        lineHeight: 22,
        marginBottom: 22,
        color: colors.textSecondary,
    },
});

export default PresetDialogModal;
