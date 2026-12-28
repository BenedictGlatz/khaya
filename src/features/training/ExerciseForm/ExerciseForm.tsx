/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MEASURES, MUSCLES, createTrainingId, isByMinutes, isLibrarySport, kindOfSport, progressOf, sportsOf, usualMeasure } from '@core/training';
import type { Exercise, Measure, Muscle, MuscleDemands, MuscleShares, SportKind, StoredExercise, Workout } from '@core/training';
import { messageAlert } from '@core/utils/confirmAlert';
import AutoSaveNote from '@shared/AutoSaveNote';
import BackButton from '@shared/BackButton';
import Button from '@shared/Button';
import Card from '@shared/Card';
import FormSection from '@shared/FormSection';
import InputField from '@shared/InputField';
import ScreenHeader from '@shared/ScreenHeader';
import SegmentedControl from '@shared/SegmentedControl';
import Stepper from '@shared/Stepper';
import { useAutoSave } from '@shared/useAutoSave';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET, PAGE_PADDING, SECTION_GAP, smallSurface } from '@theme/surfaces';
import EnduranceFields from '../EnduranceFields';
import ExerciseProgress from '../ExerciseProgress';
import SportField from '../SportField';
import StretchFields from '../StretchFields';
import { useTrainingWords } from '../useTrainingWords';
import strings from './ExerciseForm.i18n';

// Shares are changed in steps of 10 %.
const TENTHS = 10;

/** Props of {@link ExerciseForm}. */
export interface ExerciseFormProps {
    /** The exercise to change, or null for a new one. */
    exercise: Exercise | null;
    /** All exercises, for the sports there are. */
    catalogue: readonly Exercise[];
    /** The sport a new exercise starts with. */
    initialSport: string;
    /** Every workout, for how it went so far. */
    workouts: readonly Workout[];
    /** Saves the exercise: a new one on the button, a changed one after each change. */
    onSave: (exercise: StoredExercise) => unknown;
    /** Deletes an own exercise, or puts a changed one of the library back; left out, there is no such button. */
    onRemove?: () => void;
    onClose: () => void;
    /** On a sheet's colour instead of the page's. */
    onSheet?: boolean;
}

/**
 * The form of an exercise: its name, its sport, how it is measured and, with sets, how much of one each muscle gets.
 * @param props - Component props, see {@link ExerciseFormProps}
 * @returns The form
 */
const ExerciseForm = ({ exercise: current, catalogue, initialSport, workouts, onSave, onRemove, onClose, onSheet = false }: ExerciseFormProps): ReactElement => {
    // As it was opened: saving a change makes a library exercise a changed one, while the form is still open.
    const [exercise] = useState(current);
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const words = useTrainingWords();
    const [name, setName] = useState(exercise?.name ?? '');
    const [muscles, setMuscles] = useState<MuscleShares>(exercise?.muscles ?? {});
    const [sport, setSport] = useState(exercise?.sport ?? initialSport);
    const [measure, setMeasure] = useState<Measure>(exercise?.measure ?? usualMeasure(initialSport));
    const [kind, setKind] = useState<SportKind>(() => (exercise ? { trains: exercise.trains, effort: exercise.effort } : kindOfSport(catalogue, initialSport, usualMeasure(initialSport))));
    const [demands, setDemands] = useState<MuscleDemands>(exercise?.demands ?? {});
    const [area, setArea] = useState(exercise?.area);
    const [eachSide, setEachSide] = useState(exercise?.eachSide);
    // Without the name being typed, so that its chip does not appear letter by letter.
    const [sports] = useState(() => sportsOf(catalogue, language));
    const trained = MUSCLES.filter(muscle => (muscles[muscle] ?? 0) > 0);
    const progress = exercise ? progressOf(workouts, exercise.id) : [];
    const others = MUSCLES.filter(muscle => !trained.includes(muscle));

    // Whole tenths, so that 0.1 + 0.2 stays 0.3; a muscle at zero is left out.
    const setTenths = (muscle: Muscle, tenths: number): void => {
        const { [muscle]: _before, ...rest } = muscles;
        setMuscles(tenths > 0 ? { ...rest, [muscle]: tenths / TENTHS } : rest);
    };

    const changeSport = (next: string): void => {
        setSport(next);
        // Not with each letter of a new sport's name.
        if (!sports.includes(next) && !sports.includes(sport)) return;
        setMeasure(usualMeasure(next));
        setKind(kindOfSport(catalogue, next, usualMeasure(next)));
    };

    const isStretch = sport === 'stretching';
    // Holds count as sets of the muscles too; a stretch trains none.
    const trainsMuscles = (measure === 'sets' || measure === 'holds') && !isStretch;

    const goesByMinutes = isByMinutes(measure) && !isStretch;
    // Asked once for each sport of the user: its other exercises have the answers.
    const isKnownSport = exercise !== null || isLibrarySport(sport) || sports.includes(sport);

    const typed = name.trim();
    const sportName = sport.trim();
    const problem = typed === '' ? t('errorName') : sportName === '' ? t('errorSport') : null;
    // An unchanged name of the library is not stored, so it keeps following the language.
    const keepsName = exercise?.origin === 'library' && typed === exercise.name;
    const toStore = (id: string): StoredExercise => ({ id, ...(keepsName ? {} : { name: typed }), muscles, sport: sportName, measure, ...(eachSide === undefined ? {} : { eachSide }), ...(isStretch && area ? { area } : {}), ...(goesByMinutes ? { ...kind, demands } : {}) });
    useAutoSave(exercise?.id ?? null, exercise && problem === null ? toStore(exercise.id) : null, onSave);

    const create = (): void => {
        if (problem) messageAlert(t('common:error'), problem, 'warning');
        else void onSave(toStore(`own-${createTrainingId()}`));
    };

    return (
        <View style={[styles.container, onSheet ? styles.onSheet : null]} testID="exercise-form">
            <View style={styles.header}>
                <ScreenHeader title={exercise ? t('edit') : t('new')} leading={<BackButton onPress={onClose} testID="exercise-form-back" />} />
            </View>
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <InputField label={t('name')} value={name} onChangeText={setName} style={styles.flatField} testID="exercise-name" />
                <View style={styles.choice}>
                    <Text style={styles.label}>{t('sport')}</Text>
                    <SportField sports={sports} value={sport} onChange={changeSport} />
                </View>
                {isStretch ? (
                    // Where a stretch of the app belongs is known.
                    <StretchFields area={area} onArea={exercise && exercise.origin !== 'own' ? undefined : setArea} measure={measure} onMeasure={setMeasure} eachSide={eachSide ?? false} onEachSide={setEachSide} />
                ) : <View style={styles.choice}>
                    <Text style={styles.label}>{t('measure')}</Text>
                    <SegmentedControl
                        stretch
                        options={MEASURES.map(value => ({ value, label: t(`measure_${value}`), testID: `exercise-measure-${value}` }))}
                        selected={measure}
                        onSelect={setMeasure}
                    />
                </View>}
                {goesByMinutes ? <EnduranceFields key={isKnownSport ? sport : 'new'} kind={kind} onKind={setKind} demands={demands} onDemands={setDemands} isKnown={isKnownSport} /> : null}
                {progress.length > 0 ? <FormSection title={t('progress')}><ExerciseProgress points={progress} /></FormSection> : null}
                {trainsMuscles && trained.length > 0 ? (
                    <FormSection title={t('trains')}>
                        {trained.map(muscle => {
                            const tenths = Math.round((muscles[muscle] ?? 0) * TENTHS);
                            return (
                                <View key={muscle} style={styles.row}>
                                    <Text style={styles.muscle}>{words.muscle(muscle)}</Text>
                                    <Stepper
                                        value={String(tenths * TENTHS)}
                                        unit="%"
                                        onDecrease={() => setTenths(muscle, tenths - 1)}
                                        onIncrease={() => setTenths(muscle, tenths + 1)}
                                        canIncrease={tenths < TENTHS}
                                        decreaseLabel={t('less', { muscle: words.muscle(muscle) })}
                                        increaseLabel={t('more', { muscle: words.muscle(muscle) })}
                                        testID={`share-${muscle}`}
                                    />
                                </View>
                            );
                        })}
                    </FormSection>
                ) : null}
                {trainsMuscles ? <Card style={styles.others}>
                    <Text style={styles.hint}>{t('hint')}</Text>
                    <View style={styles.chips}>
                        {others.map(muscle => (
                            <TouchableOpacity key={muscle} style={styles.chip} onPress={() => setTenths(muscle, TENTHS)} accessibilityRole="button" testID={`add-muscle-${muscle}`}>
                                <Text style={styles.chipText}>+ {words.muscle(muscle)}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </Card> : null}
            </ScrollView>
            <View style={styles.footer}>
                {onRemove ? (
                    <Button
                        variant="secondary"
                        title={current?.origin === 'own' ? t('common:delete') : t('reset')}
                        onPress={onRemove}
                        textStyle={current?.origin === 'own' ? { color: colors.errorText } : undefined}
                        testID="exercise-remove"
                    />
                ) : null}
                {exercise
                    ? <View style={styles.save}><AutoSaveNote problem={problem} /></View>
                    : <Button title={t('common:add')} onPress={create} style={styles.save} testID="exercise-save" />}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    onSheet: { backgroundColor: colors.surface },
    header: { paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: 12 },
    content: { paddingHorizontal: PAGE_PADDING, paddingBottom: 24, gap: SECTION_GAP },
    flatField: { marginBottom: 0 },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 4 },
    muscle: { ...TEXT.link, color: colors.text, flexShrink: 1 },
    others: { gap: 14 },
    choice: { gap: 10 },
    label: { ...TEXT.link, color: colors.textSecondary },
    hint: { ...TEXT.secondary, color: colors.textSecondary },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { ...smallSurface(colors), minHeight: MIN_TOUCH_TARGET, borderRadius: MIN_TOUCH_TARGET / 2, paddingHorizontal: 14, justifyContent: 'center' },
    chipText: { ...TEXT.label, color: colors.text },
    footer: { flexDirection: 'row', gap: 12, paddingHorizontal: PAGE_PADDING, paddingTop: 12, paddingBottom: 24 },
    save: { flex: 1, justifyContent: 'center' },
});

export default ExerciseForm;
