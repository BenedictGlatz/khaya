/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useId } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';

const HEIGHT = 60;
// It floats as far from the edges as the bar below it.
const SIDE = 14;
const GAP_ABOVE_BAR = 4;
// The list fades out behind the upper half of the button and is gone below it.
const FADE_HEIGHT = 112;
const FADED_FROM = 0.83;

/** What a list above needs as its bottom padding, so that its last line can be scrolled clear of the button. */
export const BAR_BUTTON_CLEARANCE = HEIGHT + GAP_ABOVE_BAR + 24;

/** How much higher something has to stand that sits on the button instead of on the bar. */
export const BAR_BUTTON_TOP = HEIGHT + GAP_ABOVE_BAR;

/** Props of {@link BarButton}. */
export interface BarButtonProps {
    icon: ReactNode;
    label: string;
    /** What stands at its right, such as a number of items or a sum. */
    detail?: string;
    /** An icon after the detail, such as an arrow to another page. */
    after?: ReactNode;
    onPress: () => void;
    /** Whether a tap can be felt: for one that changes something, not one that opens a page. */
    haptic?: boolean;
    testID?: string;
}

/**
 * A page's main action as a wide button floating right above the bottom bar, the page's list fading out behind it. It is drawn
 * after the list, in a page that ends above the bar.
 * @param props - Component props, see {@link BarButtonProps}
 * @returns The button
 */
const BarButton = ({ icon, label, detail, after, onPress, haptic = false, testID }: BarButtonProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    // An id of its own: on the web the same one in a page hidden below this one would be taken and draw nothing.
    const fadeId = `button-fade-${useId().replace(/\W/g, '')}`;
    return (
        <View style={styles.place} pointerEvents="box-none">
            <View style={styles.fade} pointerEvents="none">
                <Svg width="100%" height={FADE_HEIGHT}>
                    <Defs>
                        <LinearGradient id={fadeId} x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0" stopColor={colors.background} stopOpacity={0} />
                            <Stop offset={FADED_FROM} stopColor={colors.background} stopOpacity={1} />
                        </LinearGradient>
                    </Defs>
                    <Rect width="100%" height={FADE_HEIGHT} fill={`url(#${fadeId})`} />
                </Svg>
            </View>
            <TouchableOpacity
                style={styles.button}
                onPress={haptic ? withTapFeedback(onPress) : onPress}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={detail ? `${label}, ${detail}` : label}
                testID={testID}
            >
                {icon}
                <Text style={[styles.text, styles.label]} numberOfLines={1}>{label}</Text>
                {detail ? <Text style={[styles.text, styles.detail]}>{detail}</Text> : null}
                {after}
                {haptic ? <HapticTap /> : null}
            </TouchableOpacity>
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    place: { position: 'absolute', left: 0, right: 0, bottom: 0, height: FADE_HEIGHT },
    fade: { ...StyleSheet.absoluteFillObject },
    button: {
        position: 'absolute', left: SIDE, right: SIDE, bottom: GAP_ABOVE_BAR, height: HEIGHT, borderRadius: HEIGHT / 2,
        flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, backgroundColor: colors.primary,
        shadowColor: isDarkMode ? '#000000' : '#1C1A16', shadowOffset: { width: 0, height: 8 }, shadowOpacity: isDarkMode ? 0.45 : 0.14, shadowRadius: 12, elevation: 8,
    },
    text: { ...TEXT.listItem, color: colors.onPrimary },
    label: { flex: 1 },
    detail: { fontSize: 16 },
});

export default BarButton;
