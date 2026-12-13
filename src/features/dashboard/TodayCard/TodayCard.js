/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';

/**
 * Tick mark shown inside a checked checkbox.
 * @param {object} props - Component props
 * @param {string} props.color - Stroke colour for the tick
 * @returns {React.ReactElement} Rendered tick icon
 */
const CheckIcon = ({ color }) => (
    <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <Path d="M20 6L9 17L4 12" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * One consumed-versus-target figure.
 * @param {object} props - Component props
 * @param {string} props.label - Nutrient name
 * @param {number} props.value - Amount consumed
 * @param {number} props.target - Daily target for this nutrient
 * @param {string} props.unit - Unit suffix shown after the value
 * @param {string} props.color - Accent colour for the value and bar
 * @param {object} props.styles - Themed styles from the parent
 * @param {object} props.colors - Active theme palette
 * @returns {React.ReactElement} Rendered nutrient figure
 */
const NutrientStat = ({ label, value, target, unit, color, styles, colors }) => {
    const rounded = Math.round(value);
    // A target of zero would make the ratio meaningless, so show an empty bar.
    const ratio = target > 0 ? Math.min(value / target, 1) : 0;

    return (
        <View style={styles.stat}>
            <Text style={[styles.statValue, { color }]}>{rounded}{unit}</Text>
            <Text style={styles.statTarget}>/ {Math.round(target)}{unit}</Text>
            <Text style={styles.statLabel}>{label}</Text>
            <View style={[styles.statTrack, { backgroundColor: colors.surfaceLight }]}>
                <View style={[styles.statFill, { width: `${ratio * 100}%`, backgroundColor: color }]} />
            </View>
        </View>
    );
};

/**
 * Today's quick overview: the next meal to check off, plus calories and macros
 * eaten against the day's targets.
 * @param {object} props - Component props
 * @param {object|null} props.nextMeal - Next unchecked meal entry, if any
 * @param {object} props.consumed - Calories and macros eaten so far
 * @param {object} props.targets - Daily calorie and macro targets
 * @param {boolean} [props.hasPlan] - Whether the day has any planned meals
 * @param {boolean} [props.isLoading] - Whether the day is still being read
 * @param {Function} props.onToggleMeal - Called with the entry id to check off
 * @returns {React.ReactElement} Rendered today card
 */
const TodayCard = ({
    nextMeal,
    consumed,
    targets,
    hasPlan = true,
    isLoading = false,
    onToggleMeal,
}) => {
    const { colors } = useTheme();
    const { t } = useTranslation();
    const styles = createStyles(colors);

    const renderNextMeal = () => {
        if (isLoading) {
            return <ActivityIndicator size="small" color={colors.primary} />;
        }
        if (!hasPlan) {
            return <Text style={styles.emptyText}>{t('dashboard.today.nothingPlanned')}</Text>;
        }
        if (!nextMeal) {
            return <Text style={styles.emptyText}>{t('dashboard.today.allDone')}</Text>;
        }
        return (
            <TouchableOpacity
                style={styles.mealRow}
                onPress={() => onToggleMeal(nextMeal.entryId)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: false }}
                accessibilityLabel={t('dashboard.today.markEaten', { meal: nextMeal.dishName })}
            >
                <View style={styles.checkbox} />
                <View style={styles.mealText}>
                    <Text style={styles.mealName} numberOfLines={1}>{nextMeal.dishName}</Text>
                    <Text style={styles.mealMeta}>
                        {Math.round(nextMeal.calories)} {t('common.kcal')}
                    </Text>
                </View>
                <CheckIcon color={colors.textMuted} />
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            <Text style={styles.heading}>{t('dashboard.today.title')}</Text>

            <Text style={styles.sectionLabel}>{t('dashboard.today.nextMeal')}</Text>
            {renderNextMeal()}

            <View style={styles.statsRow}>
                <NutrientStat
                    label={t('common.calories')} value={consumed.calories} target={targets.calories}
                    unit="" color={colors.primary} styles={styles} colors={colors}
                />
                <NutrientStat
                    label={t('common.protein')} value={consumed.protein} target={targets.protein}
                    unit="g" color={colors.protein} styles={styles} colors={colors}
                />
                <NutrientStat
                    label={t('common.carbs')} value={consumed.carbs} target={targets.carbs}
                    unit="g" color={colors.carbs} styles={styles} colors={colors}
                />
                <NutrientStat
                    label={t('common.fat')} value={consumed.fat} target={targets.fat}
                    unit="g" color={colors.fat} styles={styles} colors={colors}
                />
            </View>
        </View>
    );
};

const createStyles = (colors) => StyleSheet.create({
    container: {
        backgroundColor: colors.surface,
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
    },
    heading: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 12,
    },
    sectionLabel: {
        fontSize: 12,
        color: colors.textSecondary,
        marginBottom: 6,
    },
    mealRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surfaceLight,
        borderRadius: 12,
        padding: 12,
    },
    checkbox: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: colors.primary,
        marginRight: 12,
    },
    mealText: {
        flex: 1,
    },
    mealName: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
    },
    mealMeta: {
        fontSize: 12,
        color: colors.textSecondary,
        marginTop: 2,
    },
    emptyText: {
        fontSize: 14,
        color: colors.textMuted,
        paddingVertical: 12,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 16,
    },
    stat: {
        flex: 1,
        alignItems: 'center',
    },
    statValue: {
        fontSize: 17,
        fontWeight: 'bold',
    },
    statTarget: {
        fontSize: 11,
        color: colors.textMuted,
        marginTop: 1,
    },
    statLabel: {
        fontSize: 11,
        color: colors.textSecondary,
        marginTop: 2,
        marginBottom: 6,
    },
    statTrack: {
        width: '75%',
        height: 4,
        borderRadius: 2,
        overflow: 'hidden',
    },
    statFill: {
        height: '100%',
        borderRadius: 2,
    },
});

export default TodayCard;
