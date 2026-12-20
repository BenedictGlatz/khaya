/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { WEIGHT_STEP_KG } from '@core/constants';
import { useTranslations } from '@i18n/useTranslations';
import { stepWeight } from '@features/dashboard/weightEntry';
import IconButton from '@shared/IconButton';
import { MinusIcon, PlusIcon } from '@shared/icons';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { FIELD_RADIUS, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import strings from './WeightField.i18n';

// The left padding of the field, about the width of its "kg", to centre the number.
const UNIT_BALANCE = 34;

/** Props of {@link WeightField}. */
export interface WeightFieldProps {
    /** The weight as typed. */
    value: string;
    onChangeText: (text: string) => void;
    /** What − and + step from while the field is empty, such as the last weigh-in. */
    baseWeight?: number | null;
    /** Takes the keyboard at once. */
    autoFocus?: boolean;
}

/**
 * A weight in big digits between − and + buttons that step it by 0.1 kg
 * (#243), shared by the dialog that logs a weight and the sheet that corrects
 * one. Its test handles are `weight-less`, `weight-input` and `weight-more`.
 * @param props - Component props, see {@link WeightFieldProps}
 * @returns The field
 */
const WeightField = ({ value, onChangeText, baseWeight = null, autoFocus = false }: WeightFieldProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const step = (stepKg: number): void => onChangeText(stepWeight(value, stepKg, baseWeight));

    return (
        <View style={styles.row}>
            <IconButton onPress={() => step(-WEIGHT_STEP_KG)} accessibilityLabel={t('less')} testID="weight-less">
                <MinusIcon color={colors.text} size={20} />
            </IconButton>
            <View style={styles.box}>
                <TextInput
                    style={styles.input}
                    value={value}
                    onChangeText={onChangeText}
                    placeholder="75.0"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                    accessibilityLabel={t('weight')}
                    testID="weight-input"
                    selectTextOnFocus
                    autoFocus={autoFocus}
                />
                <Text style={styles.unit}>{t('common:kg')}</Text>
            </View>
            <IconButton onPress={() => step(WEIGHT_STEP_KG)} accessibilityLabel={t('more')} testID="weight-more">
                <PlusIcon color={colors.text} size={20} />
            </IconButton>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    // The weight in big digits, its unit small beside it, in a field rimmed with the accent.
    box: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'center',
        gap: 6,
        // More room on the left than the unit takes on the right, so the number sits in the middle.
        paddingLeft: UNIT_BALANCE,
        paddingRight: 14,
        borderRadius: FIELD_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.primary,
        backgroundColor: colors.surfaceLight,
    },
    input: {
        ...TEXT.cardNumber,
        color: colors.text,
        textAlign: 'center',
        paddingVertical: 10,
        minWidth: 0,
        flex: 1,
        // Web: no square focus outline inside the rounded box; the rim shows the field.
        outlineStyle: 'solid',
        outlineWidth: 0,
    },
    unit: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 15,
        color: colors.textSecondary,
    },
});

export default WeightField;
