/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ISODate } from '@core/storage/types';
import { WEEKDAY_KEYS, fromLocalISODate } from '@core/utils/dates';
import type { WeekdayKey } from '@core/utils/dates';
import { parseSleepTime, readNight } from '@core/utils/sleep';
import strings from '@features/dashboard/SleepCard/SleepCard.i18n';
import type { SleepState } from '@features/dashboard/useSleep';
import AutoSaveNote from '@shared/AutoSaveNote';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import DayChips from '@shared/DayChips';
import InputField from '@shared/InputField';
import SheetHeader from '@shared/SheetHeader';
import { useAutoSave } from '@shared/useAutoSave';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';

/** Props of {@link SleepSheet}. */
export interface SleepSheetProps {
    visible: boolean;
    /** The day of waking up it opens with, one of the last seven. */
    initialDate: ISODate;
    sleep: SleepState;
    onClose: () => void;
}

const weekdayOf = (date: ISODate): WeekdayKey => WEEKDAY_KEYS[fromLocalISODate(date).getDay()] ?? 'mon';

/**
 * The sheet to enter when a night began and ended (#530), for any of the last seven nights. The fields hold only what the
 * user typed; Apple Health's times stand behind them in grey and fill in for a field left empty. Emptying both takes the
 * typed night away. The times save themselves (ADR 0053).
 * @param props - Component props, see {@link SleepSheetProps}
 * @returns The sheet
 */
const SleepSheet = ({ visible, initialDate, sleep, onClose }: SleepSheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const [date, setDate] = useState<ISODate>(initialDate);
    const [asleepText, setAsleepText] = useState('');
    const [awakeText, setAwakeText] = useState('');
    const fill = (next: ISODate): void => {
        const { typed } = sleep.dayOf(next);
        setDate(next);
        setAsleepText(typed?.asleep ?? '');
        setAwakeText(typed?.awake ?? '');
    };
    const [wasVisible, setWasVisible] = useState(false);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) fill(initialDate);
    }

    const { health } = sleep.dayOf(date);
    const isEmpty = asleepText.trim() === '' && awakeText.trim() === '';
    const timeOf = (text: string, fromHealth: string | undefined): string | null =>
        (text.trim() === '' ? fromHealth ?? null : parseSleepTime(text));
    const night = isEmpty ? null : readNight({ asleep: timeOf(asleepText, health?.asleep), awake: timeOf(awakeText, health?.awake) });
    const isValid = isEmpty || night !== null;
    // The day is part of what is saved, as a save can still wait when another day is chosen.
    useAutoSave(visible ? date : null, isValid ? { date, night } : null, saved => sleep.save(saved.date, saved.night));

    const errorOf = (text: string): string | undefined => (text.trim() !== '' && parseSleepTime(text) === null ? t('invalid') : undefined);
    const clear = (): void => {
        setAsleepText('');
        setAwakeText('');
    };
    return (
        <BottomSheet visible={visible} onClose={onClose} avoidKeyboard testID="sleep-sheet">
            <SheetHeader title={t('title')} subtitle={t('night', { day: t(`common:weekdayLong_${weekdayOf(date)}`) })} onClose={onClose} closeTestID="sleep-close" />
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <DayChips
                    days={sleep.dates.map((day, index) => ({
                        value: index,
                        label: t(`common:weekday_${weekdayOf(day)}`),
                        accessibilityLabel: t('night', { day: t(`common:weekdayLong_${weekdayOf(day)}`) }),
                        testID: `sleep-chip-${index}`,
                    }))}
                    selected={sleep.dates.indexOf(date)}
                    onSelect={index => fill(sleep.dates[index] ?? date)}
                />
                <View style={styles.fields}>
                    <InputField
                        label={t('asleep')}
                        value={asleepText}
                        onChangeText={setAsleepText}
                        placeholder={health?.asleep}
                        keyboardType="number-pad"
                        selectTextOnFocus
                        error={errorOf(asleepText)}
                        style={styles.field}
                        testID="sleep-asleep"
                    />
                    <InputField
                        label={t('awake')}
                        value={awakeText}
                        onChangeText={setAwakeText}
                        placeholder={health?.awake}
                        keyboardType="number-pad"
                        selectTextOnFocus
                        error={errorOf(awakeText)}
                        style={styles.field}
                        testID="sleep-awake"
                    />
                </View>
                {health ? (
                    <Text style={styles.note} testID="sleep-from-health">
                        {t('fromHealth', { times: t('times', { asleep: health.asleep, awake: health.awake }) })}
                    </Text>
                ) : null}
                {isEmpty ? null : <Button title={t('clear')} onPress={clear} variant="secondary" compact testID="sleep-clear" />}
                <AutoSaveNote problem={isValid ? null : t('problem')} />
            </ScrollView>
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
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
    note: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
});

export default SleepSheet;
