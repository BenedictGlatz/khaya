/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PLANNED_EXERCISE_LIMITS } from '@core/constants';
import { REST_LIMITS, formatRest } from '@core/training';
import type { PlannedExercise } from '@core/training';
import IconButton from '@shared/IconButton';
import InputField from '@shared/InputField';
import Stepper from '@shared/Stepper';
import StudyNote from '@shared/StudyNote';
import { ChevronRightIcon, TrashIcon } from '@shared/icons';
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
    /** The rest studies suggest for it, in seconds. */
    suggestedRest: number;
    /** Shows the fields to change it. */
    open: boolean;
    onToggle: () => void;
    onChange: (entry: PlannedExercise) => void;
    /** Moves it one place up or down; left out at that end of the list. */
    onMoveUp?: () => void;
    onMoveDown?: () => void;
    onRemove: () => void;
    /** Draws the line above it, for all but the first. */
    divided: boolean;
}

/**
 * An exercise in the form of a training day: its name with sets and reps; a tap opens the fields to
 * change them, to move it and to take it out.
 * @param props - Component props, see {@link PlannedExerciseRowProps}
 * @returns The row
 */
const PlannedExerciseRow = ({
    entry, name, suggestedRest, open, onToggle, onChange, onMoveUp, onMoveDown, onRemove, divided,
}: PlannedExerciseRowProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const limits = PLANNED_EXERCISE_LIMITS;

    const changeReps = (text: string): void => {
        const digits = text.replace(/\D/g, '');
        onChange({ ...entry, reps: Math.min(limits.reps, Number(digits)) });
    };
    const rest = entry.restSeconds ?? suggestedRest;
    // The suggested rest is not stored, so it follows the suggestion again.
    const changeRest = (seconds: number): void => {
        const { restSeconds: _before, ...others } = entry;
        onChange(seconds === suggestedRest ? others : { ...others, restSeconds: seconds });
    };
    const summary = entry.sets > 0 ? `${entry.sets} × ${entry.reps}${entry.drops > 0 ? ` + ${entry.drops}` : ''}` : '–';

    const stepper = (field: 'sets' | 'drops'): ReactElement => (
        <View style={styles.field}>
            <Text style={styles.label}>{t(field)}</Text>
            <Stepper
                value={String(entry[field])}
                onDecrease={() => onChange({ ...entry, [field]: entry[field] - 1 })}
                onIncrease={() => onChange({ ...entry, [field]: entry[field] + 1 })}
                canDecrease={entry[field] > 0}
                canIncrease={entry[field] < limits[field]}
                decreaseLabel={t('fewer', { what: t(field) })}
                increaseLabel={t('more', { what: t(field) })}
                testID={`planned-${field}`}
            />
        </View>
    );

    return (
        <View style={divided ? styles.divider : null}>
            <Pressable style={styles.row} onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }} testID={`planned-${entry.exerciseId}`}>
                <Text style={styles.name}>{name}</Text>
                <Text style={styles.summary} accessibilityLabel={entry.sets > 0 ? undefined : t('noSets')}>{summary}</Text>
                <View style={open ? styles.arrowOpen : null}><ChevronRightIcon color={colors.textMuted} size={16} /></View>
            </Pressable>
            {open ? (
                <View style={styles.fields}>
                    {stepper('sets')}
                    <View style={styles.field}>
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
                    </View>
                    {stepper('drops')}
                    <View style={styles.field}>
                        <View>
                            <Text style={styles.label}>{t('rest')}</Text>
                            {rest === suggestedRest ? <Text style={styles.suggested} testID="planned-rest-suggested">{t('suggested')}</Text> : null}
                        </View>
                        <Stepper
                            value={formatRest(rest)}
                            onDecrease={() => changeRest(rest - REST_LIMITS.step)}
                            onIncrease={() => changeRest(rest + REST_LIMITS.step)}
                            canDecrease={rest > REST_LIMITS.min}
                            canIncrease={rest < REST_LIMITS.max}
                            decreaseLabel={t('fewer', { what: t('rest') })}
                            increaseLabel={t('more', { what: t('rest') })}
                            testID="planned-rest"
                        />
                    </View>
                    <StudyNote topic="rest" />
                    <View style={styles.actions}>
                        <IconButton haptic onPress={() => onMoveUp?.()} disabled={!onMoveUp} accessibilityLabel={t('moveUp')} testID="planned-up">
                            <View style={styles.arrowUp}><ChevronRightIcon color={colors.text} size={18} /></View>
                        </IconButton>
                        <IconButton haptic onPress={() => onMoveDown?.()} disabled={!onMoveDown} accessibilityLabel={t('moveDown')} testID="planned-down">
                            <View style={styles.arrowOpen}><ChevronRightIcon color={colors.text} size={18} /></View>
                        </IconButton>
                        <View style={styles.remove}>
                            <IconButton onPress={onRemove} accessibilityLabel={t('remove')} testID="planned-remove">
                                <TrashIcon color={colors.errorText} size={18} />
                            </IconButton>
                        </View>
                    </View>
                </View>
            ) : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    divider: { borderTopWidth: 1, borderTopColor: colors.line },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: MIN_TOUCH_TARGET, paddingVertical: 12 },
    name: { ...TEXT.listItem, color: colors.text, flex: 1 },
    summary: { ...TEXT.link, color: colors.textSecondary },
    arrowOpen: { transform: [{ rotate: '90deg' }] },
    arrowUp: { transform: [{ rotate: '-90deg' }] },
    fields: { gap: 12, paddingBottom: 16 },
    field: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    label: { ...TEXT.link, color: colors.textSecondary },
    suggested: { ...TEXT.label, color: colors.textMuted },
    repsField: { width: REPS_FIELD_WIDTH, marginBottom: 0 },
    repsInput: { textAlign: 'center' },
    actions: { flexDirection: 'row', gap: 10 },
    remove: { marginLeft: 'auto' },
});

export default PlannedExerciseRow;
