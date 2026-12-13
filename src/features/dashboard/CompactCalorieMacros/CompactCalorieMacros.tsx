import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import strings from './CompactCalorieMacros.i18n';

// The calorie ring's size and line width, in points.
const RING_SIZE = 60;
const RING_STROKE_WIDTH = 6;

/** Props of {@link CompactCalorieMacros}. */
export interface CompactCalorieMacrosProps {
    /** Calories eaten so far. */
    caloriesConsumed?: number;
    /** The day's calorie target. */
    caloriesTarget?: number;
    /** Protein eaten, in grams. */
    protein?: number;
    /** Carbs eaten, in grams. */
    carbs?: number;
    /** Fat eaten, in grams. */
    fat?: number;
}

/**
 * A ring filling up with the calories eaten, next to the grams of each macro.
 * @param props - Component props, see {@link CompactCalorieMacrosProps}
 * @returns The rendered summary
 */
const CompactCalorieMacros = ({
    caloriesConsumed = 0,
    caloriesTarget = 0,
    protein = 0,
    carbs = 0,
    fat = 0,
}: CompactCalorieMacrosProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);

    const center = RING_SIZE / 2;
    const radius = (RING_SIZE - RING_STROKE_WIDTH) / 2;
    const circumference = 2 * Math.PI * radius;
    // A zero target would make the ratio NaN and blank the ring.
    const progress = caloriesTarget > 0 ? Math.min(caloriesConsumed / caloriesTarget, 1) : 0;

    const macros = [
        { key: 'protein', grams: protein, color: colors.protein, label: t('common:protein') },
        { key: 'carbs', grams: carbs, color: colors.carbs, label: t('common:carbs') },
        { key: 'fat', grams: fat, color: colors.fat, label: t('common:fat') },
    ];

    return (
        <View style={[styles.container, { backgroundColor: colors.surface }]}>
            <View style={styles.calorieSection}>
                <Svg width={RING_SIZE} height={RING_SIZE}>
                    <Circle cx={center} cy={center} r={radius} stroke={colors.surfaceLight} strokeWidth={RING_STROKE_WIDTH} fill="none" />
                    {/* The progress arc starts at the top: the circle is turned a quarter back. */}
                    <Circle
                        cx={center}
                        cy={center}
                        r={radius}
                        stroke={colors.primary}
                        strokeWidth={RING_STROKE_WIDTH}
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={circumference * (1 - progress)}
                        transform={`rotate(-90 ${center} ${center})`}
                    />
                </Svg>
                <View style={styles.calorieText}>
                    <Text style={[styles.calorieValue, { color: colors.text }]}>{caloriesConsumed.toLocaleString()}</Text>
                    <Text style={[styles.calorieLabel, { color: colors.textSecondary }]}>{t('ofTarget', { target: caloriesTarget })}</Text>
                </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.surfaceLight }]} />

            <View style={styles.macrosSection}>
                {macros.map(macro => (
                    <View key={macro.key} style={styles.macroItem}>
                        <Text style={[styles.macroValue, { color: macro.color }]}>{macro.grams}g</Text>
                        <Text style={[styles.macroLabel, { color: colors.textSecondary }]}>{macro.label}</Text>
                    </View>
                ))}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 16,
        padding: 16,
    },
    calorieSection: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    calorieText: {
        marginLeft: 10,
    },
    calorieValue: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    calorieLabel: {
        fontSize: 12,
        marginTop: 2,
    },
    divider: {
        width: 1,
        height: 40,
        marginHorizontal: 16,
    },
    macrosSection: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    macroItem: {
        alignItems: 'center',
    },
    macroValue: {
        fontSize: 18,
        fontWeight: '600',
    },
    macroLabel: {
        fontSize: 12,
        marginTop: 2,
    },
});

export default CompactCalorieMacros;
