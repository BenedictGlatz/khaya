/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { copySplit, createSplit, trainingDayCount, withRhythm } from '@core/training';
import type { TrainingSplit } from '@core/training';
import { confirmAlert } from '@core/utils/confirmAlert';
import Button from '@shared/Button';
import CheckCircle from '@shared/CheckCircle';
import IconButton from '@shared/IconButton';
import { CalendarIcon, PlusIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { IntroTarget } from '../PlanIntro';
import { RhythmIcon } from '../TrainingIcons';
import type { Training } from '../useTraining';
import MoreMenu from './MoreMenu';
import NameField from './NameField';
import StepPage, { STEP_PADDING } from './StepPage';
import strings from './PlanSheet.i18n';

/** Props of {@link PlanListStep}. */
export interface PlanListStepProps {
    training: Training;
    orWarn: (change: Promise<boolean>) => Promise<boolean>;
    /** False while it only lies beside the tab shown. */
    isInFront: boolean;
    /** Goes on to when the plan's trainings are. */
    onFlow: () => void;
}

/**
 * The view "Plan": every plan, the one in use ticked, and whether it goes by weekdays or in a rhythm.
 * @param props - Component props, see {@link PlanListStepProps}
 * @returns The page
 */
const PlanListStep = ({ training, orWarn, isInFront, onFlow }: PlanListStepProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { active, splits } = training;
    const [renamingId, setRenamingId] = useState<string | null>(null);
    // Swiped away while renaming: the field goes, which keeps what was typed and closes the keyboard.
    if (!isInFront && renamingId !== null) setRenamingId(null);

    // A new plan or a copy, shown before it is stored: its name field has to be there within the tap, or iOS opens no keyboard.
    const [added, setAdded] = useState<TrainingSplit | null>(null);
    const adding = useRef<Promise<boolean>>(Promise.resolve(true));
    const shown = added && !splits.some(({ id }) => id === added.id) ? [...splits, added] : splits;

    // It has a name it can keep, which can be typed over at once.
    const add = (split: TrainingSplit, store: (split: TrainingSplit) => Promise<boolean>): void => {
        setAdded(split);
        setRenamingId(split.id);
        adding.current = orWarn(store(split)).then(isStored => {
            setAdded(null);
            return isStored;
        });
    };
    const finishRenaming = (split: TrainingSplit, name: string | null): void => {
        setRenamingId(null);
        if (!name) return;
        if (split.id === active?.id) void orWarn(training.changePlan(current => ({ ...current, name })));
        else void adding.current.then(isStored => isStored && orWarn(training.storeSplit({ ...split, name })));
    };
    const askToDelete = (split: TrainingSplit): void =>
        confirmAlert(t('deletePlanTitle'), t('deletePlanMessage', { name: split.name }), () => { void orWarn(training.removeSplit(split.id)); }, undefined, { icon: 'trash' });
    const choose = (rhythm: boolean): void => {
        if ((active?.rhythm ?? false) !== rhythm) void orWarn(training.changePlan(split => withRhythm(split, rhythm)));
        onFlow();
    };
    const flowButton = (rhythm: boolean): ReactElement => {
        const isChosen = (active?.rhythm ?? false) === rhythm;
        const color = isChosen ? colors.onPrimary : colors.text;
        return (
            <Button
                variant={isChosen ? 'primary' : 'secondary'}
                title={t(rhythm ? 'rhythm' : 'weekdays')}
                icon={rhythm ? <RhythmIcon color={color} size={22} strokeWidth={2.3} /> : <CalendarIcon color={color} size={22} strokeWidth={2.3} />}
                onPress={() => choose(rhythm)}
                style={styles.flow}
                textStyle={styles.flowText}
                testID={rhythm ? 'plan-rhythm' : 'plan-weekdays'}
            />
        );
    };

    return (
        <StepPage
            title={t('title')}
            // No tick on the plus: it would hand the tap on a moment later, and the keyboard would stay closed.
            action={<IconButton onPress={() => add(createSplit(t('newPlanName'), null, day => day), training.addSplit)} accessibilityLabel={t('newPlan')} testID="plan-new"><PlusIcon color={colors.text} size={20} strokeWidth={2.6} /></IconButton>}
            footer={active ? <IntroTarget name="flow" style={styles.flows}>{flowButton(false)}{flowButton(true)}</IntroTarget> : undefined}
            testID="plan-list"
        >
            <View style={styles.list}>
                {shown.map((split, index) => (
                    <View key={split.id} style={[styles.row, index > 0 ? styles.divider : null]}>
                        {renamingId === split.id ? <NameField name={split.name} onDone={name => finishRenaming(split, name)} /> : (
                            <>
                                <Pressable
                                    style={styles.choice}
                                    onPress={() => { if (split.id !== active?.id) void orWarn(training.chooseSplit(split.id)); }}
                                    accessibilityRole="radio"
                                    aria-checked={split.id === active?.id}
                                    testID={`plan-${index + 1}`}
                                >
                                    <CheckCircle checked={split.id === active?.id} quiet size="list" />
                                    <View style={styles.words}>
                                        <Text style={styles.name}>{split.name}</Text>
                                        <Text style={styles.detail}>{t('days', { count: trainingDayCount(split) })}</Text>
                                    </View>
                                </Pressable>
                                <MoreMenu
                                    name={split.name}
                                    onCopy={() => add(copySplit(split, t('copyName', { name: split.name })), training.storeSplit)}
                                    onRename={() => setRenamingId(split.id)}
                                    onDelete={() => askToDelete(split)}
                                    testID={`plan-more-${index + 1}`}
                                />
                            </>
                        )}
                    </View>
                ))}
            </View>
        </StepPage>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    list: { paddingHorizontal: STEP_PADDING },
    row: { flexDirection: 'row', alignItems: 'center', minHeight: 66 },
    divider: { borderTopWidth: 1.5, borderTopColor: colors.line },
    choice: { flex: 1, minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 12 },
    words: { flex: 1 },
    name: { ...TEXT.listItem, color: colors.text },
    detail: { ...TEXT.secondary, color: colors.textSecondary },
    flows: { flex: 1, flexDirection: 'row', gap: 12 },
    flow: { flex: 1, minHeight: 60, borderRadius: 30, paddingHorizontal: 8 },
    flowText: { fontSize: TEXT.listItem.fontSize },
});

export default PlanListStep;
