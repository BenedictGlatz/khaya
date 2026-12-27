/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LoggedSet, Measure } from '@core/training';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { CheckIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import SetChip, { DONE_FILL } from './SetChip';
import { setPieces } from './setPieces';
import strings from './WorkoutExerciseCard.i18n';

const SIZE = 46;
const ROW_HEIGHT = 58;
const ALL_DONE_WIDTH = 68;

/** Props of {@link SetRow}. */
export interface SetRowProps {
    sets: readonly LoggedSet[];
    measure: Measure;
    /** Ticks a set off, or takes it back. */
    onToggle: (index: number) => void;
    /** See `SetChip`. */
    pulse: number;
    /** See `SetChip`. */
    isResting: boolean;
    testID: string;
}

/**
 * The sets of an exercise in one row: ticks for those done, a wide button for the one to do now, circles for the later ones.
 * With many sets those done become one pill and the later ones a number.
 * @param props - Component props, see {@link SetRowProps}
 * @returns The row
 */
const SetRow = ({ sets, measure, onToggle, pulse, isResting, testID }: SetRowProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);

    // Both sides of a set are one, "Set 1 left" and "Set 1 right".
    const namesOf = (index: number): { label: string; short: string } => {
        const { side, drop } = sets[index] ?? {};
        if (measure === 'minutes') return { label: t('session'), short: '' };
        if (drop) return { label: t('drop'), short: t('dropShort') };
        const number = side ? Math.floor(index / 2) + 1 : index + 1;
        const name = t(measure === 'rounds' ? 'round' : 'set', { set: number });
        return side ? { label: t(side, { set: name }), short: t(side === 'left' ? 'leftShort' : 'rightShort', { set: number }) } : { label: name, short: String(number) };
    };

    return (
        <View style={styles.row} accessibilityLabel={t('sets')}>
            {setPieces(sets).map(piece => {
                if (piece.is === 'more') return <View key="more" style={styles.more}><Text style={styles.moreText} testID={`${testID}-more`}>{t('moreSets', { count: piece.count })}</Text></View>;
                if (piece.is === 'allDone') {
                    return (
                        <Pressable
                            key="allDone"
                            style={styles.allDone}
                            onPress={withTapFeedback(() => onToggle(piece.index))}
                            accessibilityRole="button"
                            accessibilityLabel={t('doneSets', { count: piece.count })}
                            accessibilityHint={t('takeLastBack')}
                            testID={`${testID}-allDone`}
                        >
                            <View style={[StyleSheet.absoluteFill, styles.fill, { opacity: isDarkMode ? DONE_FILL.dark : DONE_FILL.light }]} />
                            <CheckIcon color={colors.primaryText} size={19} strokeWidth={3.4} />
                            <HapticTap />
                        </Pressable>
                    );
                }
                const { label, short } = namesOf(piece.index);
                return (
                    <SetChip
                        key={piece.index}
                        is={piece.is}
                        label={label}
                        shortLabel={short}
                        accessibilityLabel={piece.is === 'done' ? t('doneSet', { set: label }) : label}
                        accessibilityHint={piece.is === 'later' ? undefined : t(piece.is === 'done' ? 'takeBack' : 'confirm')}
                        onPress={() => onToggle(piece.index)}
                        pulse={pulse}
                        isResting={isResting}
                        testID={`${testID}-${piece.index + 1}-done`}
                    />
                );
            })}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 10, height: ROW_HEIGHT },
    allDone: { width: ALL_DONE_WIDTH, height: SIZE, borderRadius: SIZE / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
    fill: { backgroundColor: colors.primary },
    more: { height: SIZE, borderRadius: SIZE / 2, borderWidth: SMALL_EDGE_WIDTH, borderColor: colors.edge, paddingHorizontal: 14, justifyContent: 'center' },
    moreText: { ...TEXT.link, color: colors.textSecondary },
});

export default SetRow;
