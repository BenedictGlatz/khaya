/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { ISODate } from '@core/storage/types';
import { formatDayMonthYear, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { WEIGHT_STEP_KG } from '@core/constants';
import { useTranslations } from '@i18n/useTranslations';
import { parseDisplayDate, parseWeight, stepWeight } from '@features/dashboard/weightEntry';
import { WeightIcon } from '@features/dashboard/DashboardIcons';
import strings from './WeightInputModal.i18n';
import Dialog from '@shared/Dialog';
import Button from '@shared/Button';
import InputField from '@shared/InputField';
import SegmentedControl from '@shared/SegmentedControl';
import IconButton from '@shared/IconButton';
import { MinusIcon, PlusIcon } from '@shared/icons';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { FIELD_RADIUS, SMALL_EDGE_WIDTH } from '@theme/surfaces';

// The left padding of the weight field, about the width of its "kg", to centre the number.
const UNIT_BALANCE = 34;

/** Whether the weigh-in is for today or a date the user types. */
type DateMode = 'today' | 'custom';

/** Props of {@link WeightInputModal}. */
export interface WeightInputModalProps {
    visible: boolean;
    /** The weight already saved for today; the field starts with it so it can be checked or corrected. */
    todayWeight?: number | null;
    /** The latest weigh-in, named under the field; − and + step from it while the field is empty. */
    lastEntry?: { date: ISODate; weight: number } | null;
    onClose: () => void;
    /** Called with the date and the weight in kg once both are valid. */
    onSave: (date: ISODate, weight: number) => void;
}

/**
 * A dialog to log a weight (#243), for today or another past date: the weight big between − and +
 * buttons that step it by 0.1 kg, and the last weigh-in named below. When today already has a
 * weight, the field starts with it. An invalid weight or date is named instead of being ignored.
 * @param props - Component props, see {@link WeightInputModalProps}
 * @returns The rendered dialog
 */
const WeightInputModal = ({ visible, todayWeight = null, lastEntry = null, onClose, onSave }: WeightInputModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const [weightText, setWeightText] = useState('');
    const [dateMode, setDateMode] = useState<DateMode>('today');
    const [dateText, setDateText] = useState('');
    const [problem, setProblem] = useState<'invalidWeight' | 'invalidDate' | null>(null);

    // Each time the dialog opens, the field starts with today's saved weight, if there is one.
    // Adjusted while rendering rather than in an effect (see AddIngredientModal).
    const [wasVisible, setWasVisible] = useState(false);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible && todayWeight !== null) {
            setWeightText(String(todayWeight));
        }
    }

    const reset = (): void => {
        setWeightText('');
        setDateText('');
        setDateMode('today');
        setProblem(null);
    };

    const handleClose = (): void => {
        reset();
        onClose();
    };

    const handleSave = (): void => {
        const today = new Date();
        const weight = parseWeight(weightText);
        if (weight === null) {
            setProblem('invalidWeight');
            return;
        }
        const date = dateMode === 'today' ? toLocalISODate(today) : parseDisplayDate(dateText, today);
        if (date === null) {
            setProblem('invalidDate');
            return;
        }
        onSave(date, weight);
        handleClose();
    };

    const step = (stepKg: number): void => {
        setWeightText(stepWeight(weightText, stepKg, lastEntry?.weight ?? null));
    };
    let lastText: string | null = null;
    if (lastEntry) {
        const lastDate = fromLocalISODate(lastEntry.date);
        lastText = t('last', {
            weight: lastEntry.weight.toLocaleString(language),
            date: `${lastDate.getDate()}.${lastDate.getMonth() + 1}.`,
        });
    }

    const dateModes: { value: DateMode; label: string }[] = [
        { value: 'today', label: t('today') },
        { value: 'custom', label: t('otherDate') },
    ];

    return (
        <Dialog visible={visible} onClose={handleClose} title={t('title')} icon={<WeightIcon color={colors.primaryText} />} avoidKeyboard>
            <View style={styles.dateModes}>
                <SegmentedControl options={dateModes} selected={dateMode} onSelect={setDateMode} stretch />
            </View>

            {dateMode === 'custom' ? (
                <InputField
                    label={t('dateFormat')}
                    value={dateText}
                    onChangeText={setDateText}
                    placeholder={formatDayMonthYear(new Date())}
                />
            ) : null}

            <View style={styles.valueRow}>
                <IconButton onPress={() => step(-WEIGHT_STEP_KG)} accessibilityLabel={t('less')} testID="weight-less">
                    <MinusIcon color={colors.text} size={20} />
                </IconButton>
                <View style={styles.valueBox}>
                    <TextInput
                        style={styles.valueInput}
                        value={weightText}
                        onChangeText={setWeightText}
                        placeholder="75.0"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="decimal-pad"
                        accessibilityLabel={t('weight')}
                        testID="weight-input"
                        selectTextOnFocus
                        autoFocus
                    />
                    <Text style={styles.unit}>{t('common:kg')}</Text>
                </View>
                <IconButton onPress={() => step(WEIGHT_STEP_KG)} accessibilityLabel={t('more')} testID="weight-more">
                    <PlusIcon color={colors.text} size={20} />
                </IconButton>
            </View>
            {lastText ? <Text style={styles.last}>{lastText}</Text> : null}

            {problem ? <Text style={styles.problem} accessibilityRole="alert">{t(problem)}</Text> : null}

            <View style={styles.buttons}>
                <Button variant="secondary" title={t('common:cancel')} onPress={handleClose} style={styles.button} />
                <Button title={t('common:save')} onPress={handleSave} testID="weight-save" style={styles.button} />
            </View>
        </Dialog>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    dateModes: {
        marginBottom: 16,
    },
    valueRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    // The weight in big digits, its unit small beside it, in a field rimmed with the accent.
    valueBox: {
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
    valueInput: {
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
    last: {
        ...TEXT.secondary,
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: 10,
    },
    problem: {
        ...TEXT.label,
        color: colors.error,
        textAlign: 'center',
        marginTop: 10,
    },
    buttons: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 22,
    },
    button: {
        flex: 1,
    },
});

export default WeightInputModal;
