/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { AlcoholDrink } from '@core/utils/alcohol';
import { useTranslations } from '@i18n/useTranslations';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { BackIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { FONT_FAMILY } from '@theme/typography';
import strings from './AlcoholCard.i18n';

const ICON_SIZE = 24;
const BUTTON_HEIGHT = 76;
const PATHS = {
    beer: 'M5.5 8.5V19A2 2 0 0 0 7.5 21H13.5A2 2 0 0 0 15.5 19V8.5M15.5 11H18A2 2 0 0 1 20 13V15A2 2 0 0 1 18 17H15.5M8.8 12.5V17M12.2 12.5V17M6.4 8.7A2.5 2.5 0 0 1 6.8 3.9 3.5 3.5 0 0 1 12.8 3.6 2.7 2.7 0 0 1 14.8 8.7Z',
    wine: 'M7 3H17C17.8 8.6 15.6 12.4 12 12.4S6.2 8.6 7 3ZM12 12.4V20.6M8.4 20.8H15.6M6.9 7.2H17.1',
    spirits: 'M5.8 4.5H18.2L16.8 18.6A1.6 1.6 0 0 1 15.2 20H8.8A1.6 1.6 0 0 1 7.2 18.6ZM6.5 11.5H17.5',
} as const;

/** Props of {@link DrinkButtons}. */
export interface DrinkButtonsProps {
    onAdd: (drink: AlcoholDrink) => void;
}

/**
 * The buttons to log a drink (#568), each with the size it stands for. A tap on the beer asks which of its two sizes, in the
 * same place.
 * @param props - Component props, see {@link DrinkButtonsProps}
 * @returns The row of buttons
 */
const DrinkButtons = ({ onAdd }: DrinkButtonsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const [asksBeer, setAsksBeer] = useState(false);

    const button = (kind: keyof typeof PATHS, size: string, onPress: () => void, testID: string): ReactElement => (
        <Pressable
            key={testID}
            style={styles.button}
            onPress={withTapFeedback(onPress)}
            accessibilityRole="button"
            accessibilityLabel={`${t(kind)}, ${size}`}
            testID={testID}
        >
            <Svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none">
                <Path d={PATHS[kind]} stroke={colors.textSecondary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <Text style={styles.name}>{t(kind)}</Text>
            <Text style={styles.size}>{size}</Text>
            <HapticTap />
        </Pressable>
    );
    const addBeer = (drink: AlcoholDrink): void => {
        setAsksBeer(false);
        onAdd(drink);
    };

    if (asksBeer) {
        return (
            <View style={styles.row}>
                <Pressable style={[styles.button, styles.back]} onPress={() => setAsksBeer(false)} accessibilityRole="button" accessibilityLabel={t('chooseBack')} testID="alcohol-beer-back">
                    <BackIcon color={colors.textSecondary} size={20} />
                </Pressable>
                {button('beer', t('beerSmall'), () => addBeer('beerSmall'), 'alcohol-beer-small')}
                {button('beer', t('beerLarge'), () => addBeer('beerLarge'), 'alcohol-beer-large')}
            </View>
        );
    }
    return (
        <View style={styles.row}>
            {button('beer', t('beerSizes'), () => setAsksBeer(true), 'alcohol-beer')}
            {button('wine', t('wineSize'), () => onAdd('wine'), 'alcohol-wine')}
            {button('spirits', t('spiritsSize'), () => onAdd('spirits'), 'alcohol-spirits')}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        gap: 8,
    },
    button: {
        flex: 1,
        height: BUTTON_HEIGHT,
        borderRadius: 20,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    back: {
        flex: 0.5,
    },
    name: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 14,
        lineHeight: 18,
        color: colors.text,
    },
    size: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 12,
        lineHeight: 15,
        color: colors.textSecondary,
    },
});

export default DrinkButtons;
