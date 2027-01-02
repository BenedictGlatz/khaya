/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { DEFAULT_PLANNED_WEEKS, MAX_PLANNED_PHASES } from '@core/calculations';
import type { GoalPhase } from '@core/calculations';
import phaseNames from '@features/dashboard/phaseNames.i18n';
import type { PhasePlanRow as Row } from '@features/dashboard/phasePlanRows';
import { useTranslations } from '@i18n/useTranslations';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import SheetHeader from '@shared/SheetHeader';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_GAP, PAGE_PADDING } from '@theme/surfaces';
import PhasePlanRow from './PhasePlanRow';
import strings from './PhasePlanSheet.i18n';

const PHASES: readonly GoalPhase[] = ['cut', 'maintenance', 'bulk'];

/** Props of {@link PhasePlanSheet}. */
export interface PhasePlanSheetProps {
    visible: boolean;
    /** The running phase and the planned ones. */
    rows: readonly Row[];
    /** Opens the sheet of a phase: its place among the planned ones, or null for the running one. */
    onOpen: (index: number | null) => void;
    /** Adds a phase at the end; stored at once. */
    onAppend: (phase: GoalPhase) => void;
    onClose: () => void;
}

/**
 * The sheet behind *Plan* on Start (#611): the running phase, the phases planned after it, and a button that adds another.
 * A tap on a phase opens its own sheet, with its length, its goal and its place.
 * @param props - Component props, see {@link PhasePlanSheetProps}
 * @returns The sheet
 */
const PhasePlanSheet = ({ visible, rows, onOpen, onAppend, onClose }: PhasePlanSheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { t: tPhase } = useTranslations(phaseNames);
    // "Add a phase" asks in its own place which one.
    const [isChoosing, setIsChoosing] = useState(false);
    const append = (added: GoalPhase): void => {
        setIsChoosing(false);
        onAppend(added);
    };
    const close = (): void => {
        setIsChoosing(false);
        onClose();
    };

    const appendButton = isChoosing ? (
        <View style={styles.choices}>
            {PHASES.map(choice => (
                <Button
                    key={choice}
                    compact
                    variant="secondary"
                    title={tPhase(choice)}
                    onPress={() => append(choice)}
                    accessibilityHint={t('add', { weeks: DEFAULT_PLANNED_WEEKS })}
                    style={styles.choice}
                    testID={`planned-add-${choice}`}
                />
            ))}
        </View>
    ) : (
        <Button title={t('append')} variant="outline" onPress={() => setIsChoosing(true)} style={styles.append} textStyle={styles.appendText} testID="planned-append" />
    );

    return (
        <BottomSheet visible={visible} onClose={close} testID="phase-plan-sheet">
            <SheetHeader title={t('title')} onClose={close} closeTestID="phase-plan-close" />
            <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
                {rows.map(row => <PhasePlanRow key={`${row.index}-${row.phase}`} row={row} onPress={() => onOpen(row.index)} />)}
                {/* The running phase is one of the rows, but not planned. */}
                {rows.length - 1 < MAX_PLANNED_PHASES ? appendButton : null}
            </ScrollView>
            <View style={styles.footer}>
                <Button title={t('done')} onPress={close} testID="phase-plan-done" />
            </View>
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    scroll: {
        flexGrow: 0,
        flexShrink: 1,
    },
    body: {
        paddingHorizontal: PAGE_PADDING,
        gap: LIST_ITEM_GAP,
    },
    append: {
        borderStyle: 'dashed',
        borderColor: colors.textMuted,
    },
    appendText: {
        color: colors.text,
    },
    // As high as the button whose place it takes, so nothing jumps.
    choices: {
        flexDirection: 'row',
        gap: 8,
        paddingVertical: 5,
    },
    choice: {
        flexGrow: 1,
        paddingHorizontal: 12,
    },
    footer: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 12,
    },
});

export default PhasePlanSheet;
