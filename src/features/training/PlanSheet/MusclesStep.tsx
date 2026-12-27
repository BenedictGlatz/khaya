/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { adviceKey, byUrgency, isFollowed, keptAdvice, planAdvice, planExercise, setsBeyond, withLess, withoutLastOf } from '@core/training';
import type { BodyPart, CoverGoals, Exercise, PartCover, PlanAdvice, PlannedExercise, SetsStatus, TrainingSplit } from '@core/training';
import SectionHeader from '@shared/SectionHeader';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_GAP } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import SetsBar from '../SetsBar';
import StatusLegend from '../StatusLegend';
import BodyFigures from '../WeeklySetsTile/BodyFigures';
import { figureColors } from '../WeeklySetsTile/figureColors';
import { useTrainingWords } from '../useTrainingWords';
import AdviceCard from './AdviceCard';
import DoneButton from './DoneButton';
import StepPage, { STEP_PADDING } from './StepPage';
import strings from './PlanSheet.i18n';

const FIGURES_WIDTH = 150;
const BAR_HEIGHT = 10;

/** Props of {@link MusclesStep}. */
export interface MusclesStepProps {
    /** The plan as it is in the sheet, with what was changed a moment ago. */
    split: TrainingSplit;
    catalogue: readonly Exercise[];
    goals: CoverGoals;
    /** How well the plan covers the body, from `planCover`, and for the figure also the optional parts. */
    cover: readonly PartCover[];
    statusOf: ReadonlyMap<BodyPart, SetsStatus>;
    /** False while it only lies beside the tab shown. */
    isInFront: boolean;
    /** Changes the exercises of a training. */
    onChange: (dayId: string, to: (exercises: readonly PlannedExercise[]) => PlannedExercise[]) => void;
    /** Closes the sheet. */
    onDone: () => void;
}

/**
 * The view "Muskeln": how well the plan covers the body, what would close its gaps with one tap, and the weekly sets of every part.
 * @param props - Component props, see {@link MusclesStepProps}
 * @returns The page
 */
const MusclesStep = ({ split, catalogue, goals, cover, statusOf, isInFront, onChange, onDone }: MusclesStepProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const paint = figureColors(colors, isDarkMode);

    // Worked out anew with every change of the plan, but what is shown keeps its place
    // while the user looks at it.
    const [shown, setShown] = useState<{ split: TrainingSplit; isInFront: boolean; advice: PlanAdvice[] }>(() => ({ split, isInFront, advice: planAdvice(split, catalogue, goals) }));
    if (shown.split !== split || shown.isInFront !== isInFront) {
        const fresh = planAdvice(split, catalogue, goals);
        setShown({ split, isInFront, advice: isInFront && shown.split.id === split.id ? keptAdvice(shown.advice, fresh, split, cover) : fresh });
    }

    const renderAdvice = (advice: PlanAdvice): ReactElement | null => {
        const day = split.days.find(({ id }) => id === advice.dayId);
        if (!day) return null;
        const { exercise } = advice;
        const planned = day.exercises.filter(({ exerciseId }) => exerciseId === exercise.id).length;
        return (
            <AdviceCard
                key={adviceKey(advice)}
                advice={advice}
                dayName={day.name}
                times={advice.kind === 'add' ? planned : Number(isFollowed(advice, split))}
                onFollow={() => onChange(day.id, exercises => (advice.kind === 'add' ? [...exercises, { ...planExercise(exercise), sets: advice.sets }] : withLess(exercises, advice, true)))}
                onUndo={() => onChange(day.id, exercises => (advice.kind === 'add' ? withoutLastOf(exercises, exercise.id) : withLess(exercises, advice, false)))}
            />
        );
    };
    const renderPart = ({ count, aims, status }: PartCover, index: number): ReactElement => {
        const total = count.sets + count.drops;
        const beyond = setsBeyond(count, aims.best);
        const testID = `cover-${count.part}`;
        return (
            <View key={count.part} style={[styles.part, index > 0 ? styles.divider : null]} testID={testID} accessible accessibilityLabel={`${words.part(count.part)}: ${words.setCount(total)}, ${words.status(status)}`}>
                <View style={styles.line}>
                    <Text style={styles.partName}>{words.part(count.part)}</Text>
                    {beyond > 0 ? <Text style={styles.beyond}>{t('beyondBest', { sets: words.setCount(Math.max(1, Math.round(beyond))) })}</Text> : null}
                    <Text style={[styles.count, status === 'low' || status === 'high' ? { color: paint[status].text } : null]}>{words.setCount(total)}</Text>
                </View>
                <SetsBar total={total} aims={aims} height={BAR_HEIGHT} testID={testID} />
            </View>
        );
    };

    return (
        <StepPage footer={<DoneButton title={t('finished')} onPress={onDone} testID="muscles-done" />} testID="plan-muscles">
            <View style={styles.content}>
                <View style={styles.overview}>
                    <BodyFigures statusOf={statusOf} width={FIGURES_WIDTH} label={t('figure')} />
                    <View style={styles.summary}>
                        <View>
                            <Text style={styles.best} testID="cover-best">{t('bestOf', { best: cover.filter(({ status }) => status === 'best').length, all: cover.length })}</Text>
                            <Text style={styles.bestDetail}>{t('musclesBest')}</Text>
                        </View>
                        <StatusLegend shown={statusOf.values()} />
                    </View>
                </View>
                {shown.advice.length > 0 ? (
                    <View>
                        <SectionHeader title={t('advice')} />
                        <View style={styles.advice}>{shown.advice.map(renderAdvice)}</View>
                    </View>
                ) : null}
                <View>
                    <SectionHeader title={t('weeklySets')} />
                    {byUrgency(cover).map(renderPart)}
                </View>
            </View>
        </StepPage>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    content: { paddingHorizontal: STEP_PADDING, gap: 10 },
    overview: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 3, paddingTop: 11 },
    summary: { flex: 1, gap: 10 },
    best: { fontFamily: FONT_FAMILY.display700, fontSize: 32, lineHeight: 36, color: colors.text },
    bestDetail: { ...TEXT.secondary, color: colors.textSecondary },
    advice: { gap: LIST_ITEM_GAP },
    part: { gap: 7, paddingTop: 10, paddingBottom: 13 },
    divider: { borderTopWidth: 1.5, borderTopColor: colors.line },
    line: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
    partName: { ...TEXT.button, flex: 1, color: colors.text },
    beyond: { ...TEXT.secondary, color: colors.textSecondary },
    count: { fontFamily: FONT_FAMILY.display600, fontSize: 17, color: colors.text },
});

export default MusclesStep;
