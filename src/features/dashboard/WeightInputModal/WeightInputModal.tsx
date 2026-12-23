/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { playSound } from '@core/sound';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { ISODate } from '@core/storage/types';
import { fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import { parseWeight } from '@features/dashboard/weightEntry';
import WeightField from '@features/dashboard/WeightField';
import WeighInDateField from '@features/dashboard/WeighInDateField';
import { WeightIcon } from '@features/dashboard/DashboardIcons';
import strings from './WeightInputModal.i18n';
import Dialog from '@shared/Dialog';
import Button from '@shared/Button';
import DatePickerModal from '@shared/DatePickerModal';
import SegmentedControl from '@shared/SegmentedControl';
import { TEXT } from '@theme/typography';

/** Whether the weigh-in is for today or another day, picked on the date wheels. */
type DateMode = 'today' | 'custom';

// How many years back the date wheels reach.
const PICKER_YEARS_BACK = 2;

/** Props of {@link WeightInputModal}. */
export interface WeightInputModalProps {
    visible: boolean;
    /**
     * The weight already saved for today. The field starts with it, selected so typing replaces
     * it; one that arrives while the dialog is open (from Apple Health) is taken while nothing was typed.
     */
    todayWeight?: number | null;
    /** The latest weigh-in, named under the field; − and + step from it while the field is empty. */
    lastEntry?: { date: ISODate; weight: number } | null;
    onClose: () => void;
    /** Called with the date and the weight in kg once both are valid. */
    onSave: (date: ISODate, weight: number) => void;
}

/**
 * The day before today, where "Other date" starts.
 * @param today - Today
 * @returns Yesterday's date
 */
const dayBefore = (today: Date): ISODate => {
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    return toLocalISODate(yesterday);
};

/**
 * A dialog to log a weight (#243), for today or another past day picked on the date wheels: the
 * weight big between − and + buttons that step it by 0.1 kg, and the last weigh-in named below.
 * When today already has a weight, the field starts with it. An invalid weight or a day in the
 * future is named instead of being ignored.
 * @param props - Component props, see {@link WeightInputModalProps}
 * @returns The rendered dialog
 */
const WeightInputModal = ({ visible, todayWeight = null, lastEntry = null, onClose, onSave }: WeightInputModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const [weightText, setWeightText] = useState('');
    const [dateMode, setDateMode] = useState<DateMode>('today');
    const [customDate, setCustomDate] = useState<ISODate>(() => dayBefore(new Date()));
    // The date wheels open in the dialog's place: web cannot show a Modal over a Modal.
    const [picking, setPicking] = useState(false);
    const [problem, setProblem] = useState<'invalidWeight' | 'invalidDate' | null>(null);
    // Whether the user changed the weight; until then today's saved weight fills the field.
    const [edited, setEdited] = useState(false);
    const [filledWith, setFilledWith] = useState<number | null>(null);

    // Today's saved weight goes into the field when the dialog opens, and when it arrives later
    // while nothing was typed. Adjusted while rendering rather than in an effect (see AddIngredientModal).
    if (visible && !edited && dateMode === 'today' && todayWeight !== null && todayWeight !== filledWith) {
        setFilledWith(todayWeight);
        setWeightText(String(todayWeight));
    }

    const reset = (): void => {
        setWeightText('');
        setDateMode('today');
        setCustomDate(dayBefore(new Date()));
        setPicking(false);
        setProblem(null);
        setEdited(false);
        setFilledWith(null);
    };

    const handleClose = (): void => {
        reset();
        onClose();
    };

    const changeWeight = (text: string): void => {
        setEdited(true);
        setWeightText(text);
    };

    const pickDate = (picked: Date): void => {
        setPicking(false);
        if (toLocalISODate(picked) > toLocalISODate(new Date())) {
            setProblem('invalidDate');
            return;
        }
        setProblem(null);
        setCustomDate(toLocalISODate(picked));
    };

    const handleSave = (): void => {
        const weight = parseWeight(weightText);
        if (weight === null) {
            setProblem('invalidWeight');
            return;
        }
        // The same sound whether the weight rose or fell.
        playSound('weigh-in');
        onSave(dateMode === 'today' ? toLocalISODate(new Date()) : customDate, weight);
        handleClose();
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
    const thisYear = new Date().getFullYear();
    const years = Array.from({ length: PICKER_YEARS_BACK + 1 }, (_, index) => thisYear - PICKER_YEARS_BACK + index);

    return (
        <>
            <Dialog visible={visible && !picking} onClose={handleClose} title={t('title')} icon={<WeightIcon color={colors.primaryText} />} avoidKeyboard>
                <View style={styles.dateModes}>
                    <SegmentedControl options={dateModes} selected={dateMode} onSelect={setDateMode} stretch />
                </View>

                {dateMode === 'custom' ? (
                    <View style={styles.dateField}>
                        <WeighInDateField date={customDate} onPress={() => setPicking(true)} label={t('pickDate')} testID="weight-date" />
                    </View>
                ) : null}

                <WeightField value={weightText} onChangeText={changeWeight} baseWeight={lastEntry?.weight ?? null} autoFocus />
                {lastText ? <Text style={styles.last}>{lastText}</Text> : null}

                {problem ? <Text style={styles.problem} accessibilityRole="alert">{t(problem)}</Text> : null}

                <View style={styles.buttons}>
                    <Button variant="secondary" title={t('common:cancel')} onPress={handleClose} style={styles.button} />
                    <Button title={t('common:save')} onPress={handleSave} haptic testID="weight-save" style={styles.button} />
                </View>
            </Dialog>
            <DatePickerModal
                visible={visible && picking}
                title={t('pickDate')}
                selectedDate={fromLocalISODate(customDate)}
                years={years}
                onConfirm={pickDate}
                onClose={() => setPicking(false)}
            />
        </>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    dateModes: {
        marginBottom: 16,
    },
    dateField: {
        marginBottom: 16,
    },
    last: {
        ...TEXT.secondary,
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: 10,
    },
    problem: {
        ...TEXT.label,
        color: colors.errorText,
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
