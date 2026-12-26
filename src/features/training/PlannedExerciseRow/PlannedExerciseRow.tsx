/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { DRAG_LONG_PRESS_MS, PLANNED_EXERCISE_LIMITS } from '@core/constants';
import { HOLD_LIMITS, HOLD_REST_LIMITS, REST_LIMITS, TIME_LIMITS, formatRest, toMinutes, toSeconds } from '@core/training';
import type { Measure, PlannedExercise } from '@core/training';
import IconButton from '@shared/IconButton';
import InputField from '@shared/InputField';
import Stepper from '@shared/Stepper';
import StudyNote from '@shared/StudyNote';
import { ChevronRightIcon, GripIcon, TrashIcon } from '@shared/icons';
import type { DragReorder } from '@shared/useDragReorder';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import strings from './PlannedExerciseRow.i18n';

const REPS_FIELD_WIDTH = 96;

/** Props of {@link PlannedExerciseRow}. */
export interface PlannedExerciseRowProps {
    entry: PlannedExercise;
    name: string;
    measure: Measure;
    /** The rest studies suggest for it, in seconds. */
    suggestedRest: number;
    /** Shows the fields to change it. */
    open: boolean;
    onToggle: () => void;
    onChange: (entry: PlannedExercise) => void;
    /** Its place in the list, from 0, and what drags the list's rows. */
    index: number;
    drag: DragReorder;
    /** Called when a long press picks the row up. */
    onPickUp: () => void;
    /** Moves it one place up (-1) or down (1), for screen readers. */
    onMove: (by: number) => void;
    onRemove: () => void;
}

/**
 * An exercise in the form of a training day: its name with sets and reps, minutes or rounds; a tap opens the fields to
 * change them and to take it out, a long press picks it up to drag it to another place.
 * @param props - Component props, see {@link PlannedExerciseRowProps}
 * @returns The row
 */
const PlannedExerciseRow = ({
    entry, name, measure, suggestedRest, open, onToggle, onChange, index, drag, onPickUp, onMove, onRemove,
}: PlannedExerciseRowProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const limits = PLANNED_EXERCISE_LIMITS;

    const changeReps = (text: string): void => {
        const digits = text.replace(/\D/g, '');
        onChange({ ...entry, reps: Math.min(limits.reps, Number(digits)) });
    };
    const rest = entry.restSeconds ?? suggestedRest;
    const restLimits = measure === 'holds' ? HOLD_REST_LIMITS : REST_LIMITS;
    // The suggested rest is not stored, so it follows the suggestion again.
    const changeRest = (seconds: number): void => {
        const { restSeconds: _before, ...others } = entry;
        onChange(seconds === suggestedRest ? others : { ...others, restSeconds: seconds });
    };
    const seconds = entry.seconds ?? 0;
    const changeMinutes = (text: string): void => onChange({ ...entry, seconds: toSeconds(Number(text.replace(/\D/g, ''))) });
    const time = t('minutes', { minutes: toMinutes(seconds).toLocaleString(language) });
    const setsAndReps = entry.sets > 0 ? `${entry.sets} × ${entry.reps}${entry.drops > 0 ? ` + ${entry.drops}` : ''}` : '–';

    const summary = { sets: setsAndReps, minutes: time, rounds: `${entry.sets} × ${time}`, holds: `${entry.sets} × ${t('seconds', { seconds })}` }[measure];
    const setsLabel = measure === 'rounds' ? 'rounds' : 'sets';

    const stepper = (field: 'sets' | 'drops', label: 'sets' | 'rounds' | 'drops', least = 0): ReactElement => (
        <View style={styles.field}>
            <Text style={styles.label}>{t(label)}</Text>
            <Stepper
                value={String(entry[field])}
                onDecrease={() => onChange({ ...entry, [field]: entry[field] - 1 })}
                onIncrease={() => onChange({ ...entry, [field]: entry[field] + 1 })}
                canDecrease={entry[field] > least}
                canIncrease={entry[field] < limits[field]}
                decreaseLabel={t('fewer', { what: t(label) })}
                increaseLabel={t('more', { what: t(label) })}
                testID={`planned-${field}`}
            />
        </View>
    );

    return (
        <Animated.View
            onLayout={drag.rowLayout(index)}
            style={[styles.item, index > 0 ? styles.divider : null, drag.rowMotion(index), drag.draggedIndex === index ? styles.pickedUp : null]}
        >
            <Pressable
                style={styles.row}
                onPress={onToggle}
                onLongPress={() => {
                    onPickUp();
                    drag.start(index);
                }}
                onPressIn={drag.pressIn}
                onPressOut={drag.release}
                delayLongPress={DRAG_LONG_PRESS_MS}
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                accessibilityActions={[{ name: 'moveUp', label: t('moveUp') }, { name: 'moveDown', label: t('moveDown') }]}
                onAccessibilityAction={event => onMove(event.nativeEvent.actionName === 'moveUp' ? -1 : 1)}
                testID={`planned-${entry.exerciseId}`}
            >
                <GripIcon color={colors.textMuted} size={20} />
                <Text selectable={false} style={styles.name}>{name}</Text>
                <Text selectable={false} style={styles.summary} accessibilityLabel={entry.sets > 0 ? summary : t('noSets')}>{summary}</Text>
                <View style={open ? styles.arrowOpen : null}><ChevronRightIcon color={colors.textMuted} size={16} /></View>
            </Pressable>
            {open ? (
                <View style={styles.fields}>
                    {measure === 'minutes' ? null : stepper('sets', setsLabel, measure === 'sets' ? 0 : 1)}
                    {measure === 'rounds' ? (
                        <View style={styles.field}>
                            <Text style={styles.label}>{t('roundLength')}</Text>
                            <Stepper
                                value={formatRest(seconds)}
                                onDecrease={() => onChange({ ...entry, seconds: seconds - TIME_LIMITS.step })}
                                onIncrease={() => onChange({ ...entry, seconds: seconds + TIME_LIMITS.step })}
                                canDecrease={seconds > TIME_LIMITS.minSeconds}
                                canIncrease={seconds < TIME_LIMITS.maxSeconds}
                                decreaseLabel={t('fewer', { what: t('roundLength') })}
                                increaseLabel={t('more', { what: t('roundLength') })}
                                testID="planned-round"
                            />
                        </View>
                    ) : null}
                    {measure === 'holds' ? (
                        <View style={styles.field}>
                            <Text style={styles.label}>{t('holdLength')}</Text>
                            <Stepper
                                value={String(seconds)}
                                onDecrease={() => onChange({ ...entry, seconds: seconds - HOLD_LIMITS.step })}
                                onIncrease={() => onChange({ ...entry, seconds: seconds + HOLD_LIMITS.step })}
                                canDecrease={seconds > HOLD_LIMITS.min}
                                canIncrease={seconds < HOLD_LIMITS.max}
                                decreaseLabel={t('fewer', { what: t('holdLength') })}
                                increaseLabel={t('more', { what: t('holdLength') })}
                                testID="planned-hold"
                            />
                        </View>
                    ) : null}
                    {measure === 'minutes' ? (
                        <View style={styles.field}>
                            <Text style={styles.label}>{t('length')}</Text>
                            <InputField
                                onCard
                                value={seconds > 0 ? String(Math.round(toMinutes(seconds))) : ''}
                                onChangeText={changeMinutes}
                                keyboardType="number-pad"
                                selectTextOnFocus
                                accessibilityLabel={t('length')}
                                style={styles.repsField}
                                inputStyle={styles.repsInput}
                                testID="planned-minutes"
                            />
                        </View>
                    ) : null}
                    {measure === 'sets' ? <View style={styles.field}>
                        <Text style={styles.label}>{t('reps')}</Text>
                        <InputField
                            onCard
                            value={entry.reps > 0 ? String(entry.reps) : ''}
                            onChangeText={changeReps}
                            keyboardType="number-pad"
                            selectTextOnFocus
                            accessibilityLabel={t('reps')}
                            style={styles.repsField}
                            inputStyle={styles.repsInput}
                            testID="planned-reps"
                        />
                    </View> : null}
                    {measure === 'sets' ? stepper('drops', 'drops') : null}
                    {measure === 'minutes' ? null : <View style={styles.field}>
                        <View>
                            <Text style={styles.label}>{t('rest')}</Text>
                            {rest === suggestedRest ? <Text style={styles.suggested} testID="planned-rest-suggested">{t('suggested')}</Text> : null}
                        </View>
                        <Stepper
                            value={formatRest(rest)}
                            onDecrease={() => changeRest(rest - restLimits.step)}
                            onIncrease={() => changeRest(rest + restLimits.step)}
                            canDecrease={rest > restLimits.min}
                            canIncrease={rest < restLimits.max}
                            decreaseLabel={t('fewer', { what: t('rest') })}
                            increaseLabel={t('more', { what: t('rest') })}
                            testID="planned-rest"
                        />
                    </View>}
                    {measure === 'sets' ? <StudyNote topic="rest" /> : null}
                    <View style={styles.actions}>
                        <IconButton onPress={onRemove} accessibilityLabel={t('remove')} testID="planned-remove">
                            <TrashIcon color={colors.errorText} size={18} />
                        </IconButton>
                    </View>
                </View>
            ) : null}
        </Animated.View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Opaque, so that a dragged row covers those it passes.
    item: { backgroundColor: colors.surface },
    pickedUp: { borderRadius: 16, borderWidth: 2, borderColor: colors.primary },
    divider: { borderTopWidth: 1, borderTopColor: colors.line },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: MIN_TOUCH_TARGET, paddingVertical: 12, userSelect: 'none' },
    name: { ...TEXT.listItem, color: colors.text, flex: 1 },
    summary: { ...TEXT.link, color: colors.textSecondary },
    arrowOpen: { transform: [{ rotate: '90deg' }] },
    fields: { gap: 12, paddingBottom: 16 },
    field: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    label: { ...TEXT.link, color: colors.textSecondary },
    suggested: { ...TEXT.label, color: colors.textMuted },
    repsField: { width: REPS_FIELD_WIDTH, marginBottom: 0 },
    repsInput: { textAlign: 'center' },
    actions: { alignItems: 'flex-end' },
});

export default PlannedExerciseRow;
