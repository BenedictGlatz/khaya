import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { CalendarStatus } from '@core/training';
import { useTheme } from '@theme/ThemeContext';
import { FONT_FAMILY } from '@theme/typography';
import { MOON } from '../TrainingTree/treeShapes';

/** The size of a day in the week and the month, and of one that explains a colour. */
export const DAY_MARK_SIZE = 36;
export const LEGEND_MARK_SIZE = 26;

// A day partly done shows the accent this much, so that it cannot be taken for a whole one.
const PART_OPACITY = { dark: 0.3, light: 0.38 } as const;
const MOON_BOX = 24;
const MOON_SCALE = 0.46;
const MOON_ALONE_SCALE = 0.62;
// The ring around today and the chosen day, with a gap of the card's colour.
const RING_GAP = 1.5;
const RING_WIDTH = 2.5;

/** Props of {@link DayMark}. */
export interface DayMarkProps {
    status: CalendarStatus;
    /** The day of the month; left out where the mark only explains its colour. */
    number?: number;
    isToday?: boolean;
    isSelected?: boolean;
    size?: number;
}

/**
 * A day of the training calendar as a circle: filled when all is done, pale when only a part, with a moon on a rest day, a dashed
 * ring when it was missed, and the number alone while there is nothing to say.
 * @param props - Component props, see {@link DayMarkProps}
 * @returns The circle
 */
const DayMark = ({ status, number, isToday = false, isSelected = false, size = DAY_MARK_SIZE }: DayMarkProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const middle = size / 2;
    const isFilled = status === 'full' || status === 'rest';
    const moonScale = number === undefined ? MOON_ALONE_SCALE : MOON_SCALE;
    const moonTop = number === undefined ? middle - (MOON_BOX * moonScale) / 2 : size - 14.5;
    const numberColor = isFilled ? colors.onPrimary : status === 'none' && !isToday ? colors.textMuted : colors.text;
    const ringSize = size + 2 * (RING_GAP + RING_WIDTH);

    return (
        <View style={[styles.mark, { width: size, height: size }]}>
            {isToday || isSelected ? (
                <View style={[styles.ring, { width: ringSize, height: ringSize, borderRadius: ringSize / 2, borderColor: isSelected ? colors.text : colors.primary }]} />
            ) : null}
            <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
                {isFilled ? <Circle cx={middle} cy={middle} r={middle} fill={colors.primary} /> : null}
                {status === 'part' ? <Circle cx={middle} cy={middle} r={middle} fill={colors.primary} opacity={isDarkMode ? PART_OPACITY.dark : PART_OPACITY.light} /> : null}
                {status === 'missed' ? <Circle cx={middle} cy={middle} r={middle - 1} fill="none" stroke={colors.textMuted} strokeWidth={2} strokeDasharray="3.5 4" /> : null}
                {status === 'rest' ? (
                    <Path d={MOON} fill={colors.onPrimary} transform={`translate(${middle - (MOON_BOX * moonScale) / 2} ${moonTop}) scale(${moonScale})`} />
                ) : null}
            </Svg>
            {number === undefined ? null : <Text style={[styles.number, { color: numberColor }, status === 'rest' ? styles.aboveMoon : null]}>{number}</Text>}
        </View>
    );
};

const styles = StyleSheet.create({
    mark: { alignItems: 'center', justifyContent: 'center' },
    ring: { position: 'absolute', left: -(RING_GAP + RING_WIDTH), top: -(RING_GAP + RING_WIDTH), borderWidth: RING_WIDTH },
    number: { fontFamily: FONT_FAMILY.display600, fontSize: 16, lineHeight: 18 },
    aboveMoon: { transform: [{ translateY: -4.5 }] },
});

export default DayMark;
