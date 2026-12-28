/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { setsBeyond, statusOfSets } from '@core/training';
import type { Muscle, MuscleFocus, PartLoad, PartSets, SetAims } from '@core/training';
import { ChevronDownIcon, ChevronRightIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import focusStrings from '../FocusPicker/FocusPicker.i18n';
import SetsBar from '../SetsBar';
import { figureColors } from '../WeeklySetsTile/figureColors';
import { useTrainingWords } from '../useTrainingWords';
import strings from './WeeklySetsScreen.i18n';

const BAR_HEIGHT = 14;
const ARROW = 17;

/** Props of {@link PartRow}. */
export interface PartRowProps {
    count: PartSets;
    /** What it is measured by; null for an optional part, which only shows its sets. */
    aims: SetAims | null;
    focus: MuscleFocus | undefined;
    /** How much endurance demands it, if it does. */
    load?: PartLoad;
    /** Opens the sheet of a muscle: for an optional part that endurance demands, which has no details of its own. */
    onOpenMuscle: (muscle: Muscle) => void;
    isOpen: boolean;
    onToggle: () => void;
    /** What shows below its bar while it is open. */
    children?: ReactNode;
}

/**
 * The weekly sets of a body part: one number, and its bar.
 * @param props - Component props, see {@link PartRowProps}
 * @returns The row
 */
const PartRow = ({ count, aims, focus, load, isOpen, onToggle, onOpenMuscle, children }: PartRowProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { t: focusWord } = useTranslations(focusStrings);
    const words = useTrainingWords();
    const total = count.sets + count.drops;
    const name = words.part(count.part);
    const testID = `weekly-sets-${count.part}`;
    // A little of it is not worth a word: the list stays calm.
    const demanded = load && load.level !== 'light' ? words.endurance(load.level) : null;
    const endurance = demanded ? <Text style={styles.endurance} testID={`${testID}-endurance`}>{demanded}</Text> : null;
    if (!aims) {
        if (load && demanded) {
            return (
                <Pressable style={[styles.line, styles.optional]} onPress={() => onOpenMuscle(load.muscle)} accessibilityRole="button" accessibilityLabel={`${words.loadedPart(load)}: ${words.setCount(total)}, ${demanded}`} testID={testID}>
                    <Text style={[styles.name, styles.optionalName]}>{words.loadedPart(load)}</Text>
                    {endurance}
                    <Text style={styles.name} testID={`${testID}-count`}>{words.setCount(total)}</Text>
                    <ChevronRightIcon color={colors.textMuted} size={ARROW} strokeWidth={2.6} />
                </Pressable>
            );
        }
        return (
            <View style={[styles.line, styles.optional]} testID={testID}>
                <Text style={[styles.name, styles.optionalName]}>{name}</Text>
                <Text style={[styles.name, styles.count]} testID={`${testID}-count`}>{words.setCount(total)}</Text>
                <View style={styles.noArrow} />
            </View>
        );
    }

    const status = statusOfSets(count, aims);
    const beyond = setsBeyond(count, aims.best);
    const signal = status === 'low' || status === 'high' ? { color: figureColors(colors, isDarkMode)[status].text } : null;
    const beyondWords = beyond > 0 ? t('beyond', { sets: words.setCount(beyond) }) : null;
    const spoken = [`${name}: ${words.setCount(total)}`, focus && focusWord(focus), words.status(status), beyondWords, demanded];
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
                    {endurance}
                    <Text style={[styles.name, endurance ? null : styles.count, signal]} testID={`${testID}-count`}>{words.setCount(total)}</Text>
                    <Arrow color={colors.textMuted} size={ARROW} strokeWidth={2.6} />
                </View>
                <SetsBar total={total} aims={aims} height={BAR_HEIGHT} testID={testID} />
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
    endurance: { ...TEXT.label, fontSize: 14, marginLeft: 'auto', color: colors.textSecondary },
    optional: { minHeight: 50 },
    optionalName: { color: colors.textSecondary },
    noArrow: { width: ARROW },
    mark: { borderWidth: 2, borderColor: colors.edge, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 1 },
    markText: { ...TEXT.label, fontFamily: TEXT.link.fontFamily, color: colors.textSecondary },
    inside: { backgroundColor: colors.surfaceLight, borderRadius: 20, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12, marginHorizontal: -6, marginBottom: 14 },
});

export default PartRow;
