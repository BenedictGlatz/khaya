/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { isEndurance } from '@core/training';
import type { Effort, Exercise, LoggedExercise, LoggedSet, SetChange } from '@core/training';
import { MinusIcon, PlusIcon } from '@shared/icons';
import IconButton from '@shared/IconButton';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_RADIUS, listItemSurface } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import EffortChoice from '../EffortChoice';
import { placeOf } from '../ExerciseBrowser/exercisePlaces';
import ExercisePicture from '../ExercisePicture';
import PopupMenu, { useMenuAnchor } from '../PopupMenu';
import type { MenuEntry } from '../PopupMenu';
import TimerButton from '../TimerButton';
import { ChartIcon, MoreIcon, RoundsDoneIcon } from '../TrainingIcons';
import { useProgressionWords } from '../useProgressionWords';
import { useTrainingWords } from '../useTrainingWords';
import { FIELD_ROWS } from './columns';
import SetField from './SetField';
import { setToDo } from './setPieces';
import SetRow from './SetRow';
import strings from './WorkoutExerciseCard.i18n';

const MENU_WIDTH = 262;

/** Props of {@link WorkoutExerciseCard}. */
export interface WorkoutExerciseCardProps {
    exercise: LoggedExercise;
    /** What it is, for its picture; undefined when it was deleted. */
    kind: Exercise | undefined;
    /** The sets of the last time, empty when there was none. */
    lastSets: readonly LoggedSet[];
    /** A tap on its head closes it. */
    onClose: () => void;
    onChangeSet: (index: number, change: SetChange) => void;
    onToggleSet: (index: number) => void;
    /** How strenuous it was; undefined for as usual. */
    onEffort: (effort: Effort | undefined) => void;
    /** Starts the timer at the first set still open. */
    onStartTimer: () => void;
    /** Ticks all rounds off. */
    onFinishAll: () => void;
    onAddSet: () => void;
    onRemoveSet: () => void;
    /** Opens how the exercise went so far. */
    onShowProgress: () => void;
    /** Another number lights the set to do now up once, see `SetChip`. */
    pulse: number;
    /** Whether a rest runs, during which that set stays quiet. */
    isResting: boolean;
}

/**
 * The exercise of the workout that is being done: the values of the set to do now as large numbers, below them its sets with
 * a button for that one. Everything else, such as another set, is in a menu.
 * @param props - Component props, see {@link WorkoutExerciseCardProps}
 * @returns The card
 */
const WorkoutExerciseCard = ({
    exercise, kind, lastSets, onClose, onChangeSet, onToggleSet, onEffort, onStartTimer, onFinishAll, onAddSet, onRemoveSet, onShowProgress, pulse, isResting,
}: WorkoutExerciseCardProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const why = useProgressionWords();
    const menu = useMenuAnchor();
    const { exerciseId, name, sets, measure = 'sets' } = exercise;
    const isOpen = setToDo(sets) >= 0;
    // Once all are done the last one can still be corrected.
    const index = isOpen ? setToDo(sets) : sets.length - 1;
    const set = sets[index];
    const isRounds = measure === 'rounds';
    // The same set of last time, a drop set beside a drop set, or the last of them.
    const alike = lastSets.filter(last => Boolean(last.drop) === Boolean(set?.drop));
    const last = alike[sets.slice(0, index).filter(other => Boolean(other.drop) === Boolean(set?.drop)).length] ?? alike[alike.length - 1];
    const testID = `workout-${exerciseId}`;

    const entry = (key: string, label: string, mark: ReactElement, onPress: () => void, hasDivider = false): MenuEntry =>
        ({ key, label, mark, hasDivider, testID: `${testID}-${key}`, onPress: () => { menu.close(); onPress(); } });
    const entries = [
        ...(isRounds && isOpen && sets.length > 1 ? [entry('all', t('allRounds'), <RoundsDoneIcon color={colors.text} />, onFinishAll)] : []),
        ...(measure === 'minutes' ? [] : [
            entry('add', t(isRounds ? 'addRound' : 'addSet'), <PlusIcon color={colors.text} size={21} strokeWidth={2.4} />, onAddSet),
            ...(sets.length > 1 ? [entry('remove', t(isRounds ? 'removeRound' : 'removeSet'), <MinusIcon color={colors.text} size={21} strokeWidth={2.4} />, onRemoveSet)] : []),
        ]),
        entry('progress', t('showProgress'), <ChartIcon color={colors.text} />, onShowProgress, measure !== 'minutes'),
    ];

    return (
        <View style={styles.card} testID={testID}>
            <View style={styles.head}>
                <Pressable style={styles.names} onPress={onClose} accessibilityRole="button" aria-expanded testID={`${testID}-close`}>
                    <ExercisePicture place={kind ? placeOf(kind) : 'other'} stretchArea={kind?.area} shape="row" />
                    <View style={styles.texts}>
                        <Text style={styles.name}>{name}</Text>
                        {last ? <Text style={styles.detail} testID={`${testID}-last`}>{t('last', { sets: words.loggedSets([last], measure) })}</Text> : null}
                    </View>
                </Pressable>
                {(isRounds || measure === 'holds') && isOpen ? <TimerButton label={t('timer', { name })} onPress={onStartTimer} testID={`${testID}-timer`} /> : null}
                <View ref={menu.ref} collapsable={false}>
                    <IconButton onPress={() => menu.open()} accessibilityLabel={t('options', { name })} testID={`${testID}-options`}><MoreIcon color={colors.textSecondary} size={20} /></IconButton>
                </View>
            </View>
            {set ? (
                <View style={styles.inside}>
                    {exercise.reason ? <Text style={styles.reason} testID={`${testID}-reason`}>{why.reason(exercise.reason)}</Text> : null}
                    {FIELD_ROWS[measure].map((row, place) => (
                        <View key={place} style={styles.fields}>
                            {row.map(column => <SetField key={column.key} column={column} set={set} onChange={change => onChangeSet(index, change)} testID={`${testID}-${column.key}`} />)}
                        </View>
                    ))}
                    <SetRow sets={sets} measure={measure} onToggle={onToggleSet} pulse={pulse} isResting={isResting} testID={testID} />
                    {kind && isEndurance(kind) ? (
                        <View style={styles.effort}>
                            <Text style={styles.effortLabel}>{t('effort')}</Text>
                            <EffortChoice isQuiet effort={exercise.effort ?? kind.effort} onChange={effort => onEffort(effort === kind.effort ? undefined : effort)} testID={`${testID}-effort`} />
                        </View>
                    ) : null}
                </View>
            ) : null}
            <PopupMenu anchor={menu.anchor} width={MENU_WIDTH} entries={entries} onClose={menu.close} testID={`${testID}-menu`} />
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    card: { ...listItemSurface(colors, isDarkMode), borderRadius: LIST_ITEM_RADIUS, borderWidth: 3, borderColor: colors.primaryText, paddingLeft: 9, paddingRight: 13, paddingBottom: 14 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 76 },
    names: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76 },
    texts: { flex: 1 },
    name: { ...TEXT.meal, color: colors.text },
    detail: { ...TEXT.label, fontSize: 15, lineHeight: 20, color: colors.textSecondary },
    reason: { ...TEXT.secondary, color: colors.text },
    inside: { gap: 12, paddingLeft: 4, paddingTop: 4 },
    effort: { gap: 6, paddingTop: 2 },
    effortLabel: { ...TEXT.label, color: colors.textSecondary },
    fields: { flexDirection: 'row', gap: 8 },
});

export default WorkoutExerciseCard;
