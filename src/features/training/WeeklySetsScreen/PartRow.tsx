/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HIGHEST_BEST_SETS, setsBar, statusOfSets } from '@core/training';
import type { MuscleFocus, PartSets, SetAims } from '@core/training';
import { ChevronDownIcon, ChevronRightIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import focusStrings from '../FocusPicker/FocusPicker.i18n';
import StatusFill from '../StatusFill';
import { useTrainingWords } from '../useTrainingWords';
import strings from './WeeklySetsScreen.i18n';

const BAR_HEIGHT = 14;
// What the whole width stands for, in every row: the highest range and a little room for what goes beyond.
const SCALE = HIGHEST_BEST_SETS + 1;
const ARROW = 17;

/** Props of {@link PartRow}. */
export interface PartRowProps {
    count: PartSets;
    /** What it is measured by; null for an optional part, which only shows its sets. */
    aims: SetAims | null;
    focus: MuscleFocus | undefined;
    isOpen: boolean;
    onToggle: () => void;
    /** What shows below its bar while it is open. */
    children?: ReactNode;
}

/**
 * The weekly sets of a body part: one number, and a bar in three pieces up to the minimum, to the best range and through it.
 * @param props - Component props, see {@link PartRowProps}
 * @returns The row
 */
const PartRow = ({ count, aims, focus, isOpen, onToggle, children }: PartRowProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { t: focusWord } = useTranslations(focusStrings);
    const words = useTrainingWords();
    const total = count.sets + count.drops;
    const name = words.part(count.part);
    const testID = `weekly-sets-${count.part}`;
    if (!aims) {
        return (
            <View style={[styles.line, styles.optional]} testID={testID}>
                <Text style={[styles.name, styles.optionalName]}>{name}</Text>
                <Text style={[styles.name, styles.count]} testID={`${testID}-count`}>{words.setCount(total)}</Text>
                <View style={styles.noArrow} />
            </View>
        );
    }

    const status = statusOfSets(count, aims);
    const { pieces, beyond } = setsBar(total, aims);
    const beyondWords = beyond > 0 ? t('beyond', { count: beyond }) : null;
    const spoken = [`${name}: ${words.setCount(total)}`, focus && focusWord(focus), t(status === 'untrained' ? 'low' : status), beyondWords];
    const Arrow = isOpen ? ChevronDownIcon : ChevronRightIcon;
    return (
        <View>
            <Pressable
                style={styles.row}
                onPress={onToggle}
                accessibilityRole="button"
                accessibilityLabel={spoken.filter(Boolean).join(', ')}
                aria-expanded={isOpen}
                testID={testID}
            >
                <View style={styles.line}>
                    <Text style={styles.name}>{name}</Text>
                    {focus ? <View style={styles.mark}><Text style={styles.markText} testID={`${testID}-mark`}>{focusWord(focus)}</Text></View> : null}
                    <Text style={[styles.name, styles.count, status === 'low' ? styles.low : null]} testID={`${testID}-count`}>{words.setCount(total)}</Text>
                    <Arrow color={colors.textMuted} size={ARROW} strokeWidth={2.6} />
                </View>
                <View style={styles.bar} testID={`${testID}-${status}`}>
                    {pieces.map((piece, index) => (
                        <View key={index} style={[styles.piece, { width: `${(piece.sets / SCALE) * 100}%` }]}>
                            {piece.filled > 0 ? <StatusFill status={status} height={BAR_HEIGHT} width={`${piece.filled * 100}%`} /> : null}
                        </View>
                    ))}
                    {beyond > 0 ? <Text style={styles.beyond} testID={`${testID}-beyond`}>+{beyond}</Text> : null}
                </View>
            </Pressable>
            {isOpen ? <View style={styles.inside}>{children}</View> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: { minHeight: 70, justifyContent: 'center', gap: 6 },
    line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    name: { ...TEXT.listItem, color: colors.text },
    count: { marginLeft: 'auto' },
    low: { color: colors.warningText },
    optional: { minHeight: 50 },
    optionalName: { color: colors.textSecondary },
    noArrow: { width: ARROW },
    mark: { borderWidth: 2, borderColor: colors.edge, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 1 },
    markText: { ...TEXT.label, fontFamily: TEXT.link.fontFamily, color: colors.textSecondary },
    // A weak point with more sets than its range fills the width, so its pieces give way a little to the number.
    bar: { flexDirection: 'row', alignItems: 'center', minHeight: 20 },
    piece: { flexShrink: 1, height: BAR_HEIGHT, borderRadius: BAR_HEIGHT / 2, marginRight: 4, backgroundColor: colors.track, overflow: 'hidden' },
    beyond: { ...TEXT.link, color: colors.primaryText, marginLeft: 3 },
    inside: { backgroundColor: colors.surfaceLight, borderRadius: 20, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12, marginHorizontal: -6, marginBottom: 14 },
});

export default PartRow;
