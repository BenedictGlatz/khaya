/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useContext } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, KeyboardAvoidingView, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { useTheme } from '@theme/ThemeContext';
import { useKeyboardAvoidance } from '@shared/useKeyboardAvoidance';
import { useSheetMotion } from '@shared/useSheetMotion';
import type { ThemeColors } from '@theme/colors';
import { CARD_EDGE_WIDTH, CARD_RADIUS } from '@theme/surfaces';

// The grip at the top, and the room the sheet keeps under the status bar.
const HANDLE_WIDTH = 44;
const HANDLE_HEIGHT = 5;
const MAX_HEIGHT = '92%';
// A tall sheet leaves the page's title in sight.
const TALL_HEIGHT = '85%';
const TALL_RADIUS = 34;
// Room under the last line when the phone has no home indicator.
const MIN_BOTTOM_PADDING = 20;

/** Props of {@link BottomSheet}. */
export interface BottomSheetProps {
    visible: boolean;
    /** Called by the back button and a tap on the dimmed page above. */
    onClose: () => void;
    children: ReactNode;
    /** Lifts the sheet above the keyboard (iOS and Android), for one with text fields. */
    avoidKeyboard?: boolean;
    /** Whether a tap on the dimmed page closes it. Off for a form whose typing a stray tap would lose. */
    dismissOnBackdrop?: boolean;
    /** As tall as most of the screen whatever is in it, with a card's rim. The content keeps clear of the lower edge itself, as `FadeFooter` does. */
    isTall?: boolean;
    /** As tall as its content, which reaches down to the lower edge and keeps clear of it itself, such as a picture that ends in the ground. With a card's rim. */
    isFlush?: boolean;
    /** Lies over the sheet and the page above it, such as an introduction to what is in it. */
    overlay?: ReactNode;
    testID?: string;
}

/**
 * A sheet sliding up from the bottom (#243) while the page behind fades dark: a grip
 * at its top and rounded top corners, as tall as its content up to most of the
 * screen. The content brings its own header, usually a `SheetHeader`. A swipe
 * down on its grip or header closes it (#348).
 * @param props - Component props, see {@link BottomSheetProps}
 * @returns The sheet
 */
const BottomSheet = ({ visible, onClose, children, avoidKeyboard = false, dismissOnBackdrop = true, isTall = false, isFlush = false, overlay, testID }: BottomSheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    // Read through the context, which is null outside a SafeAreaProvider (tests).
    const insets = useContext(SafeAreaInsetsContext);
    const bottomPadding = Math.max(MIN_BOTTOM_PADDING, insets?.bottom ?? 0);
    const keyboardAvoidance = useKeyboardAvoidance(avoidKeyboard);
    const motion = useSheetMotion(onClose, { visible });

    return (
        <Modal visible={motion.mounted} transparent animationType="none" onRequestClose={onClose}>
            <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, motion.backdropStyle]} />
            <KeyboardAvoidingView style={styles.overlay} {...keyboardAvoidance}>
                <Pressable style={StyleSheet.absoluteFill} onPress={dismissOnBackdrop ? onClose : undefined} accessible={false} testID={testID ? `${testID}-backdrop` : undefined} />
                <Animated.View
                    style={[styles.sheet, isTall || isFlush ? styles.rimmed : { paddingBottom: bottomPadding }, isTall ? styles.tall : null, isFlush ? styles.flush : null, motion.style]}
                    testID={testID}
                    onLayout={motion.onLayout}
                    {...motion.panHandlers}
                >
                    <View style={[styles.handle, isTall || isFlush ? styles.rimmedHandle : null]} />
                    {children}
                </Animated.View>
            </KeyboardAvoidingView>
            {overlay}
        </Modal>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        backgroundColor: colors.overlay,
    },
    sheet: {
        maxHeight: MAX_HEIGHT,
        borderTopLeftRadius: CARD_RADIUS + 8,
        borderTopRightRadius: CARD_RADIUS + 8,
        backgroundColor: colors.surface,
        borderTopWidth: 1.5,
        borderColor: colors.edge,
    },
    tall: { height: TALL_HEIGHT },
    // A picture from side to side: only the top has the rim.
    flush: { borderLeftWidth: 0, borderRightWidth: 0 },
    rimmed: {
        borderTopLeftRadius: TALL_RADIUS,
        borderTopRightRadius: TALL_RADIUS,
        borderWidth: CARD_EDGE_WIDTH,
        borderTopWidth: CARD_EDGE_WIDTH,
        borderBottomWidth: 0,
        overflow: 'hidden',
    },
    rimmedHandle: { backgroundColor: colors.edge },
    handle: {
        alignSelf: 'center',
        width: HANDLE_WIDTH,
        height: HANDLE_HEIGHT,
        borderRadius: HANDLE_HEIGHT / 2,
        backgroundColor: colors.line,
        marginTop: 10,
    },
});

export default BottomSheet;
