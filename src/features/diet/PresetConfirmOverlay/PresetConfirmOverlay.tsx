/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import common from '@i18n/common.i18n';
import { FONT_FAMILY } from '@theme/typography';

// Alpha suffix for the cancel button's faint border.
const CANCEL_BORDER_ALPHA = '40';

/** A message, or a question when it carries an action to confirm. */
export interface PresetDialog {
    title: string;
    message: string;
    /** Set for a question; the dialog then offers Cancel and Confirm (or Delete). */
    onConfirm?: () => void;
    /** Whether confirming deletes something, which turns the button red. */
    isDestructive?: boolean;
}

/** Props of {@link PresetConfirmOverlay}. */
export interface PresetConfirmOverlayProps {
    dialog: PresetDialog;
    onDismiss: () => void;
}

/**
 * A message or question drawn over the preset dialog. It lives inside the
 * dialog rather than as a second modal, which iOS and web do not stack reliably.
 * @param props - Component props, see {@link PresetConfirmOverlayProps}
 * @returns The rendered overlay
 */
const PresetConfirmOverlay = ({ dialog, onDismiss }: PresetConfirmOverlayProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(common);
    const styles = createStyles(colors);
    const { onConfirm } = dialog;

    return (
        <View style={styles.overlay}>
            <View style={styles.box} accessibilityRole="alert">
                <Text style={styles.title}>{dialog.title}</Text>
                <Text style={styles.message}>{dialog.message}</Text>
                <View style={styles.buttons}>
                    {onConfirm ? (
                        <>
                            <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={onDismiss}>
                                <Text style={[styles.buttonText, styles.cancelText]}>{t('common:cancel')}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.button, dialog.isDestructive ? styles.destructiveButton : styles.confirmButton]}
                                onPress={onConfirm}
                                testID="preset-dialog-confirm"
                            >
                                <Text style={styles.buttonText}>{dialog.isDestructive ? t('common:delete') : t('common:confirm')}</Text>
                            </TouchableOpacity>
                        </>
                    ) : (
                        <TouchableOpacity style={[styles.button, styles.confirmButton]} onPress={onDismiss} testID="preset-dialog-ok">
                            <Text style={styles.buttonText}>{t('common:ok')}</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: colors.overlay,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        zIndex: 100,
    },
    box: {
        width: '100%',
        maxWidth: 320,
        borderRadius: 16,
        padding: 24,
        elevation: 8,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        backgroundColor: colors.surface,
    },
    title: {
        fontSize: 18,
        fontFamily: FONT_FAMILY.body800,
        marginBottom: 8,
        color: colors.text,
    },
    message: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 20,
        color: colors.textSecondary,
    },
    buttons: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 10,
    },
    button: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 10,
        minWidth: 80,
        alignItems: 'center',
    },
    cancelButton: {
        borderWidth: 1,
        borderColor: colors.textMuted + CANCEL_BORDER_ALPHA,
        backgroundColor: colors.surface,
    },
    confirmButton: {
        backgroundColor: colors.primary,
    },
    destructiveButton: {
        backgroundColor: colors.error,
    },
    buttonText: {
        fontSize: 14,
        fontFamily: FONT_FAMILY.body700,
        color: colors.onPrimary,
    },
    cancelText: {
        color: colors.text,
    },
});

export default PresetConfirmOverlay;
