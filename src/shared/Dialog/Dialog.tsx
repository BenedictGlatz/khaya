/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useKeyboardAvoidance } from '@shared/useKeyboardAvoidance';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { CARD_PADDING, PAGE_PADDING, cardSurface } from '@theme/surfaces';

// Wide enough for two buttons side by side, narrow enough to read as a dialog on a tablet.
const DIALOG_MAX_WIDTH = 400;
// The round wash behind a dialog's icon.
const ICON_CIRCLE = 56;

/** The wash behind a dialog's icon: the accent, red for a loss, amber for a warning. */
export type DialogIconTone = 'accent' | 'danger' | 'warning';

/** Props of {@link Dialog}. */
export interface DialogProps {
    visible: boolean;
    /** Called by the back button, and by a tap beside the dialog unless `dismissOnBackdrop` is off. */
    onClose: () => void;
    /** The dialog's heading, already translated. Left out, the content brings its own. */
    title?: string;
    children: ReactNode;
    /** Whether a tap beside the dialog closes it. Off for a dialog that must be answered. */
    dismissOnBackdrop?: boolean;
    /** Lifts the dialog above the keyboard (iOS and Android), for one with a text field. */
    avoidKeyboard?: boolean;
    /** An icon above the title, on a soft round wash. */
    icon?: ReactNode;
    /** The wash behind the icon: the accent's, the error colour's for something lost for good, amber for a warning. */
    iconTone?: DialogIconTone;
    /** Extra layout for the card: its width, gaps. */
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

/**
 * A dialog in the middle of the screen (#243): the dimmed page behind, and a
 * card with the theme's card surface holding a title and the content. Every
 * small dialog of the app is built on it, so they all look and close alike.
 * @param props - Component props, see {@link DialogProps}
 * @returns The dialog
 */
const Dialog = ({
    visible, onClose, title, children, dismissOnBackdrop = true, avoidKeyboard = false, icon, iconTone = 'accent', style, testID,
}: DialogProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    let iconWash = null;
    if (iconTone === 'danger') iconWash = styles.iconDanger;
    if (iconTone === 'warning') iconWash = styles.iconWarning;
    const keyboardAvoidance = useKeyboardAvoidance(avoidKeyboard);

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <KeyboardAvoidingView style={styles.overlay} {...keyboardAvoidance}>
                {/* Behind the card, so a tap on the card never reaches it. */}
                <Pressable
                    style={StyleSheet.absoluteFill}
                    onPress={dismissOnBackdrop ? onClose : undefined}
                    accessible={false}
                    testID={testID ? `${testID}-backdrop` : undefined}
                />
                <View style={[styles.card, style]} testID={testID}>
                    {icon ? <View style={[styles.icon, iconWash]}>{icon}</View> : null}
                    {title ? <Text style={styles.title} accessibilityRole="header">{title}</Text> : null}
                    {children}
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: PAGE_PADDING,
        backgroundColor: colors.overlay,
    },
    card: {
        ...cardSurface(colors, isDarkMode),
        width: '100%',
        maxWidth: DIALOG_MAX_WIDTH,
        padding: CARD_PADDING + 4,
    },
    icon: {
        width: ICON_CIRCLE,
        height: ICON_CIRCLE,
        borderRadius: ICON_CIRCLE / 2,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    iconDanger: {
        backgroundColor: colors.errorSoft,
    },
    iconWarning: {
        backgroundColor: colors.warningSoft,
    },
    title: {
        ...TEXT.cardTitle,
        color: colors.text,
        marginBottom: 12,
    },
});

export default Dialog;
