import React, { useContext, useId } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';

const FADE_HEIGHT = 28;
// Room under the buttons when the phone has no home indicator.
const MIN_BOTTOM = 26;

/** What a list above needs as its bottom padding, so that its last line can be scrolled clear of the buttons. */
export const FADE_FOOTER_CLEARANCE = 130;

/** Props of {@link FadeFooter}. */
export interface FadeFooterProps {
    /** The buttons, side by side. */
    children: ReactNode;
}

/**
 * Buttons at the lower edge of a tall sheet, with the list above fading out behind them. Drawn after the list, and over it.
 * @param props - Component props, see {@link FadeFooterProps}
 * @returns The footer
 */
const FadeFooter = ({ children }: FadeFooterProps): ReactElement => {
    const { colors } = useTheme();
    // An id of its own: on the web the same one in another sheet would be taken and draw nothing.
    const gradientId = `footer-fade-${useId().replace(/[^\w-]/g, '')}`;
    // Read through the context, which is null outside a SafeAreaProvider (tests).
    const bottom = Math.max(MIN_BOTTOM, useContext(SafeAreaInsetsContext)?.bottom ?? 0);
    return (
        <View style={styles.footer} pointerEvents="box-none">
            <View pointerEvents="none">
                <Svg width="100%" height={FADE_HEIGHT}>
                    <Defs>
                        <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0" stopColor={colors.surface} stopOpacity={0} />
                            <Stop offset="1" stopColor={colors.surface} stopOpacity={1} />
                        </LinearGradient>
                    </Defs>
                    <Rect x="0" y="0" width="100%" height={FADE_HEIGHT} fill={`url(#${gradientId})`} />
                </Svg>
            </View>
            <View style={[styles.buttons, { paddingBottom: bottom, backgroundColor: colors.surface }]}>{children}</View>
        </View>
    );
};

const styles = StyleSheet.create({
    footer: { position: 'absolute', left: 0, right: 0, bottom: 0 },
    buttons: { flexDirection: 'row', gap: 12, paddingHorizontal: 15, paddingTop: 4 },
});

export default FadeFooter;
