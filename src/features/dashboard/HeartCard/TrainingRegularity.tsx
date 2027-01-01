/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { REGULAR_TRAINING_SHARE } from '@core/constants/dayScore';
import type { TrainingRegularity as Regularity } from '@core/score';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import strings from './HeartCard.i18n';

const BAR_HEIGHT = 10;
const PERCENT = 100;

/** Props of {@link TrainingRegularity}. */
export interface TrainingRegularityProps {
    regularity: Regularity;
}

/**
 * How many of the planned trainings of the last four weeks were done (#556): the share, a bar with a mark at 80 %, where
 * regular begins, and a line that says what the mark is for.
 * @param props - Component props, see {@link TrainingRegularityProps}
 * @returns The block
 */
const TrainingRegularity = ({ regularity }: TrainingRegularityProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { done, planned, share, missing, isRegular } = regularity;
    // Rounded down: 79.6 % is not yet the 80 % of the mark.
    const percent = Math.floor(share * PERCENT);
    return (
        <View style={styles.block} testID="heart-training">
            <View style={styles.row}>
                <View style={styles.texts}>
                    <Text style={styles.label}>{t('training')}</Text>
                    <Text style={styles.count} testID="heart-training-count">{t('trainingCount', { done, planned })}</Text>
                </View>
                <Text style={[styles.percent, isRegular ? styles.regular : null]} testID="heart-training-percent">{t('percent', { percent })}</Text>
            </View>
            <View style={styles.bar}>
                <View style={[styles.done, { width: `${share * PERCENT}%` }]} />
                <View style={styles.mark} />
            </View>
            <Text style={styles.hint} testID="heart-training-hint">{isRegular ? t('regular') : t('irregular', { count: missing })}</Text>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    block: {
        gap: 8,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    texts: {
        flex: 1,
    },
    label: {
        ...TEXT.listItem,
        color: colors.text,
    },
    count: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    percent: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 22,
        lineHeight: 26,
        color: colors.text,
    },
    regular: {
        color: colors.primaryText,
    },
    bar: {
        height: BAR_HEIGHT,
        borderRadius: BAR_HEIGHT / 2,
        backgroundColor: colors.track,
    },
    done: {
        height: BAR_HEIGHT,
        borderRadius: BAR_HEIGHT / 2,
        backgroundColor: colors.primary,
    },
    mark: {
        position: 'absolute',
        left: `${REGULAR_TRAINING_SHARE * PERCENT}%`,
        top: -3,
        bottom: -3,
        width: 3,
        marginLeft: -1.5,
        borderRadius: 1.5,
        backgroundColor: colors.text,
    },
    hint: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
});

export default TrainingRegularity;
