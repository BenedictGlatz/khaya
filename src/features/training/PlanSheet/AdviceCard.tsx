/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PLANNED_REPS } from '@core/training';
import type { PlanAdvice, SetsStatus } from '@core/training';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { CheckIcon, MinusIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_RADIUS, MIN_TOUCH_TARGET, SMALL_EDGE_WIDTH, listItemSurface } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import { PickButtons, placeOf } from '../ExerciseBrowser';
import ExercisePicture from '../ExercisePicture';
import { MUSCLE_AREAS, isFromBehind } from '../MuscleThumb';
import type { MuscleArea } from '../MuscleThumb';
import { figureColors } from '../WeeklySetsTile/figureColors';
import { useTrainingWords } from '../useTrainingWords';
import strings from './PlanSheet.i18n';

const TICK = 32;

/** Props of {@link AdviceCard}. */
export interface AdviceCardProps {
    advice: PlanAdvice;
    /** The name of the training it is about. */
    dayName: string;
    /** How often an exercise to add is in that training, or 1 once an exercise has the fewer sets. */
    times: number;
    /** Follows it; an exercise can be added more than once. */
    onFollow: () => void;
    /** Takes it back. */
    onUndo: () => void;
}

/**
 * A piece of advice for the plan: an exercise to add, with the muscles it helps, or one that could have fewer sets. One tap follows
 * it, and it stays to take it back.
 * @param props - Component props, see {@link AdviceCardProps}
 * @returns The card
 */
const AdviceCard = ({ advice, dayName, times, onFollow, onUndo }: AdviceCardProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const { exercise, parts } = advice;
    const isFollowed = times > 0;
    const muscles = parts.map(words.part).join(', ');
    const place = placeOf(exercise);
    const isBack = (MUSCLE_AREAS as readonly string[]).includes(place) && isFromBehind(place as MuscleArea, parts);
    const lit = new Map<typeof parts[number], SetsStatus>(parts.map(part => [part, 'best']));

    const renderWhat = (): string => {
        if (advice.kind === 'add') return t('adviceAdd', { sets: advice.sets, reps: PLANNED_REPS, day: dayName });
        return advice.to === 0 ? t('adviceOut', { day: dayName }) : t('adviceLess', { from: advice.entry.sets, to: advice.to, day: dayName });
    };
    return (
        <View style={[styles.card, isFollowed ? styles.followed : null]} testID={`advice-${exercise.id}`}>
            <ExercisePicture place={place} shape="row" statusOf={lit} isBack={isBack} />
            <View style={styles.words}>
                <Text style={styles.name}>{exercise.name}</Text>
                <Text style={styles.muscles}>{advice.kind === 'add' ? muscles : t('adviceLessFor', { muscles })}</Text>
                <Text style={styles.what}>{renderWhat()}</Text>
            </View>
            {advice.kind === 'add' ? <PickButtons exercise={exercise} times={times} onAdd={onFollow} onRemove={onUndo} /> : (
                <Pressable
                    style={styles.button}
                    onPress={withTapFeedback(isFollowed ? onUndo : onFollow)}
                    accessibilityRole="button"
                    accessibilityLabel={t(isFollowed ? 'adviceUndo' : 'adviceShorten', { name: exercise.name })}
                    testID={`advice-${exercise.id}-less`}
                >
                    {isFollowed
                        ? <View style={styles.tick}><CheckIcon color={colors.onPrimary} size={18} strokeWidth={3.2} /></View>
                        : <MinusIcon color={figureColors(colors, isDarkMode).high.text} size={22} strokeWidth={2.8} />}
                    <HapticTap />
                </Pressable>
            )}
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    card: { ...listItemSurface(colors, isDarkMode), flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 84, borderRadius: LIST_ITEM_RADIUS, borderWidth: SMALL_EDGE_WIDTH, borderColor: colors.edge, paddingVertical: 9, paddingLeft: 10, paddingRight: 14 },
    followed: { borderColor: colors.primaryText },
    words: { flex: 1 },
    name: { ...TEXT.listItem, color: colors.text },
    muscles: { ...TEXT.secondary, color: colors.textSecondary },
    what: { ...TEXT.secondary, color: colors.textMuted },
    button: { width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET, marginRight: -8, alignItems: 'center', justifyContent: 'center' },
    tick: { width: TICK, height: TICK, borderRadius: TICK / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
});

export default AdviceCard;
