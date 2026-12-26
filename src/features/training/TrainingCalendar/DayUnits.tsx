/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { CalendarDay, Workout } from '@core/training';
import Button from '@shared/Button';
import Card from '@shared/Card';
import { CheckIcon, ChevronRightIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useCalendarWords } from './useCalendarWords';

const TICK_SIZE = 30;

/** A training of the day, with its workout once it is done. */
interface Entry {
    id: string;
    name: string;
    workout: Workout | null;
}

/** A training of the day, with its workout once it is done. */
interface Entry {
    id: string;
    name: string;
    workout: Workout | null;
}

/** Props of {@link DayUnits}. */
export interface DayUnitsProps {
    day: CalendarDay;
    /** What was done in a workout in a few words, e.g. "3 Runden, 12 Minuten". */
    summaryOf: (workout: Workout) => string;
    onOpen: (workout: Workout) => void;
    /** Logs a missed training as done, by its id. */
    onLog: (dayId: string) => void;
    /** Whether a training is still in the plan, so that it can be logged. */
    canLog: (dayId: string) => boolean;
}

/**
 * The trainings of the day chosen in the calendar: what was done, and what can still be logged.
 * @param props - Component props, see {@link DayUnitsProps}
 * @returns The heading and the list
 */
const DayUnits = ({ day, summaryOf, onOpen, onLog, canLog }: DayUnitsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const words = useCalendarWords();
    const entries: Entry[] = [
        ...day.units.map(({ day: { id, name }, workout }) => ({ id, name: workout?.dayName ?? name, workout })),
        ...day.extra.map(workout => ({ id: workout.id, name: workout.dayName, workout })),
    ];
    const isPast = day.status === 'missed' || day.status === 'part';
    const renderWords = ({ name, workout }: Entry): ReactElement => (
        <>
            <View style={[styles.tick, workout ? styles.done : styles.missed]}>
                {workout ? <CheckIcon color={colors.onPrimary} size={17} strokeWidth={3.2} /> : null}
            </View>
            <View style={styles.words}>
                <Text style={styles.name}>{name}</Text>
                <Text style={styles.summary}>{workout ? summaryOf(workout) : words.t(isPast && !day.isToday ? 'missed' : 'notYet')}</Text>
            </View>
        </>
    );
    return (
        <View style={styles.section}>
            <Text style={styles.heading} accessibilityRole="header">{words.day(day.date)}</Text>
            <Card style={styles.card}>
                {entries.length === 0 ? <Text style={[styles.summary, styles.nothing]}>{words.t(day.status === 'rest' ? 'rest' : 'nothing')}</Text> : null}
                {entries.map((entry, index) => {
                    const style = [styles.row, index > 0 ? styles.divider : null];
                    const testID = `calendar-unit-${index}`;
                    const { id, workout } = entry;
                    if (workout) {
                        return (
                            <Pressable key={workout.id} style={style} onPress={() => onOpen(workout)} accessibilityRole="button" testID={testID}>
                                {renderWords(entry)}
                                <ChevronRightIcon color={colors.textMuted} size={20} strokeWidth={2.6} />
                            </Pressable>
                        );
                    }
                    // Not a disabled button: on the web that would disable the button inside it too.
                    return (
                        <View key={id} style={style} testID={testID}>
                            {renderWords(entry)}
                            {isPast && canLog(id) ? (
                                <Button compact variant="secondary" title={words.t('logLater')} accessibilityHint={words.t('logLaterLabel', { name: entry.name })} onPress={() => onLog(id)} testID={`calendar-log-${index}`} />
                            ) : null}
                        </View>
                    );
                })}
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    section: { gap: 12 },
    heading: { ...TEXT.section, color: colors.text },
    card: { paddingHorizontal: 16, paddingVertical: 2 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64 },
    divider: { borderTopWidth: 1.5, borderTopColor: colors.line },
    tick: { width: TICK_SIZE, height: TICK_SIZE, borderRadius: TICK_SIZE / 2, alignItems: 'center', justifyContent: 'center' },
    done: { backgroundColor: colors.primary },
    missed: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.textMuted },
    words: { flex: 1 },
    name: { ...TEXT.listItem, color: colors.text },
    summary: { ...TEXT.secondary, color: colors.textSecondary },
    nothing: { paddingVertical: 20 },
});

export default DayUnits;
