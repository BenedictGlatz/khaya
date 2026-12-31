/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { HomeCardSize } from '@core/utils/homeCards';
import { useTranslations } from '@i18n/useTranslations';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import strings from './CardSizeSwitch.i18n';

const OPTION_WIDTH = 42;
const EYE_SIZE = 19;
const TILE_HEIGHT = 11;

/** Props of {@link CardSizeSwitch}. */
export interface CardSizeSwitchProps {
    /** The card's name, for a screen reader. */
    name: string;
    /** The sizes the card comes in. */
    sizes: readonly HomeCardSize[];
    selected: HomeCardSize;
    onSelect: (size: HomeCardSize) => void;
    /** testID of the options, each with its size in front of the card: `home-card-off-water`. */
    card: string;
}

/**
 * How big Start shows a card, as three small pictures (#565): a crossed eye for off, two halves for the tile that
 * shares its row, one piece for the large card.
 * @param props - Component props, see {@link CardSizeSwitchProps}
 * @returns The switch
 */
const CardSizeSwitch = ({ name, sizes, selected, onSelect, card }: CardSizeSwitchProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const { t } = useTranslations(strings);

    const picture = (size: HomeCardSize, color: string): ReactElement => {
        switch (size) {
            case 'off':
                return (
                    <Svg width={EYE_SIZE} height={EYE_SIZE} viewBox="0 0 24 24" fill="none">
                        <Path
                            d="M10 5.2A9.6 9.6 0 0 1 12 5c5 0 8.6 4 9.8 7a13 13 0 0 1-2.9 4.2M6.4 6.6A13.3 13.3 0 0 0 2.2 12c1.2 3 4.8 7 9.8 7a9.5 9.5 0 0 0 5-1.4M9.9 10a3 3 0 0 0 4.2 4.2M3 3l18 18"
                            stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
                        />
                    </Svg>
                );
            case 'compact':
                return (
                    <View style={styles.halves}>
                        <View style={[styles.half, { backgroundColor: color }]} />
                        <View style={[styles.half, styles.otherHalf, { backgroundColor: color }]} />
                    </View>
                );
            case 'full':
                return <View style={[styles.whole, { backgroundColor: color }]} />;
        }
    };

    return (
        <View style={styles.strip} accessibilityRole="radiogroup" accessibilityLabel={name}>
            {sizes.map(size => {
                const isSelected = size === selected;
                return (
                    <Pressable
                        key={size}
                        style={[styles.option, isSelected ? styles.selected : null]}
                        onPress={withTapFeedback(() => onSelect(size))}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: isSelected }}
                        accessibilityLabel={`${name}: ${t(size)}`}
                        testID={`home-card-${size}-${card}`}
                    >
                        {picture(size, isSelected ? colors.text : colors.textMuted)}
                        <HapticTap />
                    </Pressable>
                );
            })}
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    strip: {
        flexDirection: 'row',
        padding: 2,
        borderRadius: MIN_TOUCH_TARGET / 2 + 3,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.surfaceLight,
    },
    option: {
        width: OPTION_WIDTH,
        height: MIN_TOUCH_TARGET - 2,
        borderRadius: OPTION_WIDTH / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    selected: {
        // Sunk into the dark strip, raised from the light one.
        backgroundColor: isDarkMode ? colors.background : colors.surface,
        shadowColor: '#000000',
        shadowOpacity: 0.2,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 1 },
        elevation: 1,
    },
    halves: {
        flexDirection: 'row',
        gap: 2,
    },
    half: {
        width: 8,
        height: TILE_HEIGHT,
        borderRadius: 3,
    },
    otherHalf: {
        opacity: 0.45,
    },
    whole: {
        width: 18,
        height: TILE_HEIGHT + 1,
        borderRadius: 4,
    },
});

export default CardSizeSwitch;
