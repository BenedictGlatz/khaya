import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { MAX_CYCLING_MINUTES, MAX_STEPS } from '@core/constants';
import type { ISODate } from '@core/storage/types';
import { WEEKDAY_KEYS, fromLocalISODate } from '@core/utils/dates';
import { parseCount } from '@core/utils/steps';
import strings from '@features/dashboard/StepsCard/StepsCard.i18n';
import type { StepsState } from '@features/dashboard/useSteps';
import AutoSaveNote from '@shared/AutoSaveNote';
import BottomSheet from '@shared/BottomSheet';
import DayChips from '@shared/DayChips';
import InputField from '@shared/InputField';
import SheetHeader from '@shared/SheetHeader';
import { useAutoSave } from '@shared/useAutoSave';
import { useTranslations } from '@i18n/useTranslations';
import { PAGE_PADDING } from '@theme/surfaces';

/** Props of {@link StepsSheet}. */
export interface StepsSheetProps {
    visible: boolean;
    /** The day it opens with, one of the last seven. */
    initialDate: ISODate;
    steps: StepsState;
    onClose: () => void;
}

// An empty field says more than a 0 that has to be deleted first.
const asText = (value: number): string => (value > 0 ? String(value) : '');

/**
 * The sheet to enter a day's steps and minutes of cycling (#542), for any of the last seven days. The numbers are those of
 * the whole day, and they save themselves (ADR 0053).
 * @param props - Component props, see {@link StepsSheetProps}
 * @returns The sheet
 */
const StepsSheet = ({ visible, initialDate, steps, onClose }: StepsSheetProps): ReactElement => {
    const { t, language } = useTranslations(strings);
    const [date, setDate] = useState<ISODate>(initialDate);
    const [stepsText, setStepsText] = useState('');
    const [minutesText, setMinutesText] = useState('');
    // The day's steps the field was last filled with or that were saved from it.
    const [knownSteps, setKnownSteps] = useState(0);
    const walked = parseCount(stepsText, MAX_STEPS);
    const cycled = parseCount(minutesText, MAX_CYCLING_MINUTES);
    const fill = (next: ISODate): void => {
        const day = steps.dayOf(next);
        setDate(next);
        setKnownSteps(day.steps);
        setStepsText(asText(day.steps));
        setMinutesText(asText(day.cyclingMinutes));
    };
    const [wasVisible, setWasVisible] = useState(false);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) fill(initialDate);
    } else if (visible && steps.dayOf(date).steps !== knownSteps) {
        // Apple Health sent more while the sheet is open (#546): an untouched field follows, or saving the cycling would
        // put the old steps back.
        setKnownSteps(steps.dayOf(date).steps);
        if (walked === knownSteps) setStepsText(asText(steps.dayOf(date).steps));
    }

    const isValid = walked !== null && cycled !== null;
    // The day is part of what is saved, as a save can still wait when another day is chosen.
    useAutoSave(visible ? date : null, isValid ? { date, steps: walked, cyclingMinutes: cycled } : null, ({ date: savedDate, ...day }) => steps.save(savedDate, day));

    const invalid = (max: number): string => t('invalid', { max: max.toLocaleString(language) });
    return (
        <BottomSheet visible={visible} onClose={onClose} avoidKeyboard testID="steps-sheet">
            <SheetHeader title={t('title')} onClose={onClose} closeTestID="steps-close" />
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <DayChips
                    days={steps.dates.map((day, index) => {
                        const weekday = WEEKDAY_KEYS[fromLocalISODate(day).getDay()] ?? 'mon';
                        return { value: index, label: t(`common:weekday_${weekday}`), accessibilityLabel: t(`common:weekdayLong_${weekday}`), testID: `steps-chip-${index}` };
                    })}
                    selected={steps.dates.indexOf(date)}
                    onSelect={index => fill(steps.dates[index] ?? date)}
                />
                <View style={styles.fields}>
                    <InputField
                        label={t('steps')}
                        value={stepsText}
                        onChangeText={setStepsText}
                        placeholder="0"
                        keyboardType="number-pad"
                        selectTextOnFocus
                        error={walked === null ? invalid(MAX_STEPS) : undefined}
                        style={styles.field}
                        testID="steps-input"
                    />
                    <InputField
                        label={t('cycling')}
                        value={minutesText}
                        onChangeText={setMinutesText}
                        placeholder="0"
                        keyboardType="number-pad"
                        suffix="min"
                        selectTextOnFocus
                        error={cycled === null ? invalid(MAX_CYCLING_MINUTES) : undefined}
                        style={styles.field}
                        testID="cycling-input"
                    />
                </View>
                <AutoSaveNote problem={isValid ? null : t('problem')} />
            </ScrollView>
        </BottomSheet>
    );
};

const styles = StyleSheet.create({
    scroll: {
        flexShrink: 1,
    },
    content: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 8,
        paddingBottom: 16,
        gap: 16,
    },
    fields: {
        flexDirection: 'row',
        gap: 12,
    },
    field: {
        flex: 1,
        marginBottom: 0,
    },
});

export default StepsSheet;
