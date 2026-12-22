import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, KeyboardAvoidingView, Modal, Platform, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import useSheetInsets from '@shared/useSheetInsets';
import { useSheetMotion } from '@shared/useSheetMotion';
import { SHEET_DRAG_ZONE_PX } from '@core/constants';

/** Props of {@link PageSheet}. */
export interface PageSheetProps {
    visible: boolean;
    /** Called by the back button and a swipe down from the top. */
    onClose: () => void;
    children: ReactNode;
}

// iOS draws a page sheet itself and closes it with a swipe of its own.
const IS_IOS = Platform.OS === 'ios';

/**
 * A form that slides up over the whole screen, as the dish and ingredient
 * forms: a page sheet on iOS, the full screen elsewhere, lifted above the
 * keyboard and clear of the status bar. A swipe down that starts on its
 * header closes it, as iOS does with its page sheets (#348); on the web the
 * page behind shows as it slides away.
 * @param props - Component props, see {@link PageSheetProps}
 * @returns The sheet
 */
const PageSheet = ({ visible, onClose, children }: PageSheetProps): ReactElement => {
    const { colors } = useTheme();
    // Keeps the header (and its close button) out from under the status bar.
    const sheetInsets = useSheetInsets();
    const motion = useSheetMotion(onClose, {
        visible,
        zoneHeight: sheetInsets.paddingTop + SHEET_DRAG_ZONE_PX,
        enabled: !IS_IOS,
    });

    return (
        <Modal
            visible={motion.mounted}
            // Off iOS the hook slides the sheet, so the page behind can fade in place.
            animationType={IS_IOS ? 'slide' : 'none'}
            presentationStyle="pageSheet"
            // Off iOS, see-through, so the page behind shows while the sheet is swiped away.
            transparent={!IS_IOS}
            onRequestClose={onClose}
        >
            {IS_IOS ? null : <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }, motion.backdropStyle]} />}
            <Animated.View style={[styles.frame, motion.style]} onLayout={motion.onLayout} {...motion.panHandlers}>
                <KeyboardAvoidingView
                    behavior={IS_IOS ? 'padding' : 'height'}
                    style={[styles.frame, sheetInsets, { backgroundColor: colors.background }]}
                >
                    {children}
                </KeyboardAvoidingView>
            </Animated.View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    frame: { flex: 1 },
});

export default PageSheet;
