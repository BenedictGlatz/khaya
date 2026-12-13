import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@theme/ThemeContext';

/**
 * Compact inline display of calorie ring and macro values for meal plan headers.
 * @param {object} props - Component props
 * @param {number} [props.caloriesConsumed] - Calories consumed so far
 * @param {number} [props.caloriesTarget] - Daily calorie target
 * @param {number} [props.protein] - Protein consumed in grams
 * @param {number} [props.carbs] - Carbs consumed in grams
 * @param {number} [props.fat] - Fat consumed in grams
 * @returns {React.ReactElement} Rendered compact calorie macros display
 */
const CompactCalorieMacros = ({
    caloriesConsumed = 0,
    caloriesTarget = 0,
    protein = 0,
    carbs = 0,
    fat = 0,
}) => {
    const { colors } = useTheme();
    const { t } = useTranslation();

    // Calculate calorie ring
    const size = 60;
    const strokeWidth = 6;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    // A zero target would make the ratio NaN and blank the ring.
    const progress = caloriesTarget > 0 ? Math.min(caloriesConsumed / caloriesTarget, 1) : 0;
    const strokeDashoffset = circumference * (1 - progress);

    return (
        <View style={[styles.container, { backgroundColor: colors.surface }]}>
            {/* Calorie Ring */}
            <View style={styles.calorieSection}>
                <Svg width={size} height={size} style={styles.ring}>
                    {/* Background circle */}
                    <Circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        stroke={colors.surfaceLight}
                        strokeWidth={strokeWidth}
                        fill="none"
                    />
                    {/* Progress circle */}
                    <Circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        stroke={colors.primary}
                        strokeWidth={strokeWidth}
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        transform={`rotate(-90 ${size / 2} ${size / 2})`}
                    />
                </Svg>
                <View style={styles.calorieTextContainer}>
                    <Text style={[styles.calorieValue, { color: colors.text }]}>{caloriesConsumed.toLocaleString()}</Text>
                    <Text style={[styles.calorieLabel, { color: colors.textSecondary }]}>{t('components.compactCalorieMacros.ofTarget', { target: caloriesTarget })}</Text>
                </View>
            </View>

            {/* Divider */}
            <View style={[styles.divider, { backgroundColor: colors.surfaceLight }]} />

            {/* Macros */}
            <View style={styles.macrosSection}>
                <View style={styles.macroItem}>
                    <Text style={[styles.macroValue, { color: colors.protein }]}>{protein}g</Text>
                    <Text style={[styles.macroLabel, { color: colors.textSecondary }]}>{t('common:protein')}</Text>
                </View>
                <View style={styles.macroItem}>
                    <Text style={[styles.macroValue, { color: colors.carbs }]}>{carbs}g</Text>
                    <Text style={[styles.macroLabel, { color: colors.textSecondary }]}>{t('common:carbs')}</Text>
                </View>
                <View style={styles.macroItem}>
                    <Text style={[styles.macroValue, { color: colors.fat }]}>{fat}g</Text>
                    <Text style={[styles.macroLabel, { color: colors.textSecondary }]}>{t('common:fat')}</Text>
                </View>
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

    // Calorie Section
    calorieSection: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    ring: {},
    calorieTextContainer: {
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

    // Divider
    divider: {
        width: 1,
        height: 40,
        marginHorizontal: 16,
    },

    // Macros Section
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
