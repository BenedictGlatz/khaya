/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import i18n from '@i18n/i18n';
import { CloseIcon, PlusIcon } from '@shared/icons';
import { formatGrams, parseAmount } from '@features/diet/mealTuning';
import type { TuningRow } from '@features/diet/mealTuning';
import strings from './MealTuningList.i18n';
import { FONT_FAMILY } from '@theme/typography';

const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };

/** Props of {@link MealTuningList}. */
export interface MealTuningListProps {
    rows: TuningRow[];
    /** A row's grams in one portion changed (0: left out). */
    onChangeGrams: (row: TuningRow, grams: number) => void;
    /** Sets every row back to the dish's amounts. */
    onReset: () => void;
}

/**
 * The ingredients of one portion of a planned dish, each with its grams to
 * type over. A changed row is marked; a cross leaves an ingredient out and a
 * plus brings it back. Shown in the portion dialog.
 * @param props - Component props, see {@link MealTuningListProps}
 * @returns The list
 */
const MealTuningList = ({ rows, onChangeGrams, onReset }: MealTuningListProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    // What is being typed, by ingredient id; shown instead of the formatted grams until the field is left.
    const [drafts, setDrafts] = useState<Record<number, string>>({});
    const anyTuned = rows.some(row => row.isTuned);

    const type = (row: TuningRow, text: string): void => {
        setDrafts(current => ({ ...current, [row.ingredientId]: text }));
        const grams = parseAmount(text);
        if (grams !== null) onChangeGrams(row, grams);
    };
    const leave = (row: TuningRow): void => {
        setDrafts(({ [row.ingredientId]: _left, ...others }) => others);
    };

    return (
        <View>
            <View style={styles.header}>
                <Text style={styles.title}>{t('title')}</Text>
                {anyTuned ? (
                    <TouchableOpacity onPress={() => { setDrafts({}); onReset(); }} hitSlop={HIT_SLOP} accessibilityRole="button">
                        <Text style={styles.reset}>{t('reset')}</Text>
                    </TouchableOpacity>
                ) : null}
            </View>
            {rows.map(row => {
                const isLeftOut = row.grams === 0;
                return (
                    <View key={row.ingredientId} style={styles.row} testID={`tuning-row-${row.ingredientId}`}>
                        <View style={styles.nameColumn}>
                            <Text style={[styles.name, isLeftOut ? styles.nameLeftOut : null]} numberOfLines={1}>{row.name}</Text>
                            {row.isTuned ? <Text style={styles.changed}>{t('changed')}</Text> : null}
                        </View>
                        <TextInput
                            style={[styles.input, row.isTuned ? styles.inputTuned : null]}
                            value={drafts[row.ingredientId] ?? formatGrams(row.grams, i18n.language)}
                            onChangeText={text => type(row, text)}
                            onBlur={() => leave(row)}
                            keyboardType="decimal-pad"
                            selectTextOnFocus
                            accessibilityLabel={t('grams', { name: row.name })}
                            testID={`tuning-grams-${row.ingredientId}`}
                        />
                        <Text style={styles.unit}>g</Text>
                        <TouchableOpacity
                            style={styles.toggle}
                            onPress={() => { leave(row); onChangeGrams(row, isLeftOut ? row.dishGrams ?? 0 : 0); }}
                            hitSlop={HIT_SLOP}
                            accessibilityRole="button"
                            accessibilityLabel={isLeftOut ? t('restore', { name: row.name }) : t('leaveOut', { name: row.name })}
                        >
                            {isLeftOut
                                ? <PlusIcon color={colors.primaryText} size={16} />
                                : <CloseIcon color={colors.textMuted} size={16} />}
                        </TouchableOpacity>
                    </View>
                );
            })}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    title: {
        fontSize: 14,
        fontFamily: FONT_FAMILY.body700,
        color: colors.textSecondary,
    },
    reset: {
        fontSize: 13,
        fontFamily: FONT_FAMILY.body700,
        color: colors.primaryText,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 4,
    },
    nameColumn: {
        flex: 1,
        marginRight: 8,
    },
    name: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 15,
        color: colors.text,
    },
    nameLeftOut: {
        color: colors.textMuted,
        textDecorationLine: 'line-through',
    },
    changed: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 11,
        color: colors.primaryText,
    },
    input: {
        width: 72,
        paddingVertical: 6,
        paddingHorizontal: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.surfaceLight,
        fontFamily: FONT_FAMILY.body600,
        fontSize: 15,
        textAlign: 'right',
        color: colors.text,
        backgroundColor: colors.background,
    },
    inputTuned: {
        borderColor: colors.primary,
    },
    unit: {
        width: 16,
        marginLeft: 4,
        fontFamily: FONT_FAMILY.body600,
        fontSize: 14,
        color: colors.textSecondary,
    },
    toggle: {
        padding: 6,
        marginLeft: 4,
    },
});

export default MealTuningList;
