/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { ISODate } from '@core/storage/types';
import { formatDayMonthYear, toLocalISODate } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import { parseDisplayDate, parseWeight } from '@features/dashboard/weightEntry';
import strings from './WeightInputModal.i18n';
import Dialog from '@shared/Dialog';
import Button from '@shared/Button';
import InputField from '@shared/InputField';
import SegmentedControl from '@shared/SegmentedControl';
import { TEXT } from '@theme/typography';

/** Whether the weigh-in is for today or a date the user types. */
type DateMode = 'today' | 'custom';

/** Props of {@link WeightInputModal}. */
export interface WeightInputModalProps {
    visible: boolean;
    /** The weight already saved for today; the field starts with it so it can be checked or corrected. */
    todayWeight?: number | null;
    onClose: () => void;
    /** Called with the date and the weight in kg once both are valid. */
    onSave: (date: ISODate, weight: number) => void;
}

/**
 * A dialog to log a weight, for today or another past date. When today already
 * has a weight, the field starts with it. An invalid weight or date is named
 * under the fields instead of being ignored.
 * @param props - Component props, see {@link WeightInputModalProps}
 * @returns The rendered dialog
 */
const WeightInputModal = ({ visible, todayWeight = null, onClose, onSave }: WeightInputModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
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

    const dateModes: { value: DateMode; label: string }[] = [
        { value: 'today', label: t('today') },
        { value: 'custom', label: t('otherDate') },
    ];

    return (
        <Dialog visible={visible} onClose={handleClose} title={t('title')} avoidKeyboard>
            <Text style={styles.label}>{t('date')}</Text>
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

            <InputField
                label={t('weight')}
                value={weightText}
                onChangeText={setWeightText}
                placeholder="75.0"
                keyboardType="decimal-pad"
                testID="weight-input"
                autoFocus
            />

            {problem ? <Text style={styles.problem} accessibilityRole="alert">{t(problem)}</Text> : null}

            <View style={styles.buttons}>
                <Button compact variant="secondary" title={t('common:cancel')} onPress={handleClose} style={styles.button} />
                <Button compact title={t('common:save')} onPress={handleSave} testID="weight-save" style={styles.button} />
            </View>
        </Dialog>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    label: {
        ...TEXT.label,
        marginBottom: 6,
        marginLeft: 4,
        color: colors.textSecondary,
    },
    dateModes: {
        marginBottom: 16,
    },
    problem: {
        ...TEXT.label,
        color: colors.error,
        marginBottom: 12,
    },
    buttons: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 4,
    },
    button: {
        flex: 1,
    },
});

export default WeightInputModal;
