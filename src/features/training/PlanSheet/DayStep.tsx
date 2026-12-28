/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { moveItem } from '@core/training';
import type { BodyPart, Exercise, PlannedExercise, SetsStatus, TrainingDay } from '@core/training';
import Button from '@shared/Button';
import { ChevronDownIcon, PlusIcon } from '@shared/icons';
import { useDragReorder } from '@shared/useDragReorder';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_GAP, MIN_TOUCH_TARGET } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import { IntroTarget } from '../PlanIntro';
import PlannedExerciseCard from '../PlannedExerciseCard';
import type { ProgressionContext } from '../PlannedExerciseCard';
import PopupMenu, { useMenuAnchor } from '../PopupMenu';
import DoneButton from './DoneButton';
import MoreMenu from './MoreMenu';
import NameField from './NameField';
import StepPage, { STEP_PADDING } from './StepPage';
import strings from './PlanSheet.i18n';

const MENU_WIDTH = 262;

/** Props of {@link DayStep}. */
export interface DayStepProps {
    day: TrainingDay;
    /** Every training of the plan, to show another one. */
    days: readonly TrainingDay[];
    onDay: (dayId: string) => void;
    /** Its exercises as they are now, and changing them. */
    exercises: readonly PlannedExercise[];
    onChange: (exercises: PlannedExercise[]) => void;
    /** What their progressions go by. */
    progress: ProgressionContext;
    exerciseById: ReadonlyMap<string, Exercise>;
    /** How well the plan trains each part of the body, with these exercises. */
    statusOf: ReadonlyMap<BodyPart, SetsStatus>;
    onRename: (name: string) => void;
    onCopy: () => void;
    onDelete: () => void;
    /** Goes on to the exercises to add. */
    onAdd: () => void;
    /** Whether a workout of it is under way. */
    isUnderWay: boolean;
    onStart: () => void;
    /** Back to the schedule. */
    onBack: () => void;
}

/**
 * A training of the schedule with its exercises, each opened in place to change it. The title
 * leads to the plan's other trainings, the menu starts it.
 * @param props - Component props, see {@link DayStepProps}
 * @returns The page
 */
const DayStep = ({ day, days, onDay, exercises, onChange, progress, exerciseById, statusOf, onRename, onCopy, onDelete, onAdd, isUnderWay, onStart, onBack }: DayStepProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const [openId, setOpenId] = useState<string | null>(null);
    const [isRenaming, setIsRenaming] = useState(false);
    const { ref, anchor, open, close } = useMenuAnchor();

    const move = (from: number, to: number): void => onChange(moveItem(exercises, from, to - from));
    const drag = useDragReorder(exercises.length, move);

    const renderHeading = (): ReactElement => {
        if (isRenaming) {
            return (
                <NameField
                    name={day.name}
                    onDone={name => {
                        setIsRenaming(false);
                        if (name) onRename(name);
                    }}
                />
            );
        }
        const title = <Text style={styles.title} numberOfLines={1} testID="plan-title">{day.name}</Text>;
        if (days.length < 2) return <View style={styles.heading}>{title}</View>;
        return (
            <View ref={ref} collapsable={false} style={styles.heading}>
                <Pressable style={styles.choose} onPress={() => open()} accessibilityRole="button" accessibilityLabel={t('chooseDay', { name: day.name })} testID="day-choose">
                    {title}
                    <ChevronDownIcon color={colors.textMuted} size={18} strokeWidth={3} />
                </Pressable>
                <PopupMenu
                    anchor={anchor}
                    width={MENU_WIDTH}
                    entries={days.map((other, index) => ({
                        key: other.id,
                        label: other.name,
                        tone: other.id === day.id ? 'accent' : undefined,
                        onPress: () => {
                            close();
                            setOpenId(null);
                            onDay(other.id);
                        },
                        testID: `day-choose-${index + 1}`,
                    }))}
                    onClose={close}
                    testID="day-choose-menu"
                />
            </View>
        );
    };

    return (
        <StepPage
            title={day.name}
            heading={renderHeading()}
            onBack={onBack}
            canScroll={drag.draggedIndex === null}
            action={isRenaming ? null : (
                <MoreMenu
                    isButton
                    name={day.name}
                    start={exercises.length > 0 ? { label: t(isUnderWay ? 'continue' : 'start'), onPress: onStart } : undefined}
                    onCopy={onCopy}
                    onRename={() => setIsRenaming(true)}
                    onDelete={onDelete}
                    testID="day-more"
                />
            )}
            footer={<DoneButton title={t('finished')} onPress={onBack} testID="day-done" />}
            testID="plan-day"
        >
            <View style={styles.content}>
                {exercises.length === 0 ? <Text style={styles.empty}>{t('noExercises')}</Text> : null}
                <View style={styles.list} {...drag.panHandlers}>
                    {exercises.map((entry, index) => (
                        <PlannedExerciseCard
                            key={entry.id}
                            entry={entry}
                            exercise={exerciseById.get(entry.exerciseId)}
                            name={exerciseById.get(entry.exerciseId)?.name ?? t('unknown')}
                            statusOf={statusOf}
                            isOpen={openId === entry.id}
                            onToggle={() => setOpenId(openId === entry.id ? null : entry.id)}
                            onChange={changed => onChange(exercises.map(other => (other.id === changed.id ? changed : other)))}
                            progress={progress}
                            index={index}
                            drag={drag}
                            // Its own fields close; another card's stay, or the held one would slip from under the finger.
                            onPickUp={() => setOpenId(openId === entry.id ? null : openId)}
                            onMove={by => move(index, index + by)}
                            onRemove={() => onChange(exercises.filter(other => other.id !== entry.id))}
                        />
                    ))}
                </View>
                <IntroTarget name="exercises">
                    <Button variant="secondary" title={t('addExercises')} icon={<PlusIcon color={colors.text} size={20} strokeWidth={2.6} />} onPress={onAdd} style={styles.add} testID="day-add-exercise" />
                </IntroTarget>
            </View>
        </StepPage>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    heading: { flex: 1, justifyContent: 'center' },
    choose: { alignSelf: 'flex-start', maxWidth: '100%', minHeight: MIN_TOUCH_TARGET, flexDirection: 'row', alignItems: 'center', gap: 6 },
    title: { ...TEXT.section, fontSize: 24, lineHeight: 29, flexShrink: 1, color: colors.text },
    content: { paddingHorizontal: STEP_PADDING, paddingTop: 6, gap: LIST_ITEM_GAP },
    list: { gap: LIST_ITEM_GAP },
    empty: { ...TEXT.secondary, color: colors.textSecondary, textAlign: 'center', padding: 24 },
    add: { minHeight: 52, borderRadius: 26 },
});

export default DayStep;
