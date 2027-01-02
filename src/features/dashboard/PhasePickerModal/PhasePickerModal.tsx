/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { FIELD_RADIUS, LIST_ITEM_RADIUS, PAGE_PADDING, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import type { GoalPhase } from '@core/calculations';
import { useTranslations } from '@i18n/useTranslations';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import SheetHeader from '@shared/SheetHeader';
import CheckCircle from '@shared/CheckCircle';
import { PhaseIcon } from '@features/dashboard/DashboardIcons';
import strings from './PhasePickerModal.i18n';

// The round wash behind a phase's sign.
const ICON_CIRCLE = 46;

/** One phase the sheet offers. */
export interface PhaseOption {
    id: GoalPhase;
    label: string;
    /** The daily calorie target the phase gives; left out when unknown (no profile yet). */
    calories?: number;
}

/** Props of {@link PhasePickerModal}. */
export interface PhasePickerModalProps {
    visible: boolean;
    options: PhaseOption[];
    selected: GoalPhase;
    onSelect: (phase: GoalPhase) => void;
    onClose: () => void;
    /** The phase's start and end, as shown. */
    startText: string;
    endText: string;
    /** Called from the date tiles, to open the date pickers. */
    onPickStart: () => void;
    onPickEnd: () => void;
    /** Goes on to the sheet that plans further phases (#635). */
    onPlan: () => void;
}

/**
 * The sheet that chooses the goal phase (#243): each phase with its sign, what it does and the
 * daily target it gives, the current one ticked; below, the phase's start and end, each a tile
 * that opens its date picker, and a button that leads to the phases after it.
 * @param props - Component props, see {@link PhasePickerModalProps}
 * @returns The sheet
 */
const PhasePickerModal = ({
    visible, options, selected, onSelect, onClose, startText, endText, onPickStart, onPickEnd, onPlan,
}: PhasePickerModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);

    const describe = (option: PhaseOption): string => {
        const hint = t(option.id);
        if (option.calories === undefined || option.calories <= 0) return hint;
        return t('withCalories', { hint, calories: Math.round(option.calories).toLocaleString(language) });
    };

    return (
        <BottomSheet visible={visible} onClose={onClose} testID="phase-sheet">
            <SheetHeader title={t('title')} subtitle={t('subtitle')} onClose={onClose} closeTestID="phase-sheet-close" />
            <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
                {options.map(option => {
                    const isSelected = option.id === selected;
                    return (
                        <Pressable
                            key={option.id}
                            style={[styles.option, isSelected ? styles.optionSelected : null]}
                            onPress={() => onSelect(option.id)}
                            testID={`phase-option-${option.id}`}
                            accessibilityRole="radio"
                            accessibilityState={{ selected: isSelected }}
                        >
                            <View style={styles.iconCircle}>
                                <PhaseIcon phase={option.id} color={colors.primaryText} />
                            </View>
                            <View style={styles.texts}>
                                <Text style={styles.name}>{option.label}</Text>
                                <Text style={styles.description}>{describe(option)}</Text>
                            </View>
                            <CheckCircle checked={isSelected} quiet />
                        </Pressable>
                    );
                })}

                <Text style={styles.period}>{t('period')}</Text>
                <View style={styles.dates}>
                    <Pressable
                        style={styles.dateTile}
                        onPress={onPickStart}
                        accessibilityRole="button"
                        accessibilityLabel={t('startSpoken', { date: startText })}
                        testID="phase-sheet-start"
                    >
                        <Text style={styles.dateLabel}>{t('start')}</Text>
                        <Text style={styles.dateValue}>{startText}</Text>
                    </Pressable>
                    <Pressable
                        style={styles.dateTile}
                        onPress={onPickEnd}
                        accessibilityRole="button"
                        accessibilityLabel={t('endSpoken', { date: endText })}
                        testID="phase-sheet-end"
                    >
                        <Text style={styles.dateLabel}>{t('end')}</Text>
                        <Text style={styles.dateValue}>{endText}</Text>
                    </Pressable>
                </View>
            </ScrollView>
            {/* Below the list, so that it is in view on a small phone too. */}
            <View style={styles.footer}>
                <Button title={t('planMore')} variant="outline" onPress={onPlan} testID="phase-sheet-plan" />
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
        gap: 12,
    },
    footer: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 16,
    },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        padding: 14,
        borderRadius: LIST_ITEM_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceLight,
    },
    optionSelected: {
        backgroundColor: colors.primarySoft,
        borderColor: colors.primary,
    },
    iconCircle: {
        width: ICON_CIRCLE,
        height: ICON_CIRCLE,
        borderRadius: ICON_CIRCLE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.background,
    },
    texts: {
        flex: 1,
        gap: 2,
    },
    name: {
        ...TEXT.cardTitle,
        fontSize: 19,
        color: colors.text,
    },
    description: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    period: {
        ...TEXT.label,
        color: colors.textSecondary,
        marginTop: 10,
        marginLeft: 4,
    },
    dates: {
        flexDirection: 'row',
        gap: 12,
    },
    dateTile: {
        flex: 1,
        gap: 2,
        paddingVertical: 12,
        paddingHorizontal: 18,
        borderRadius: FIELD_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceLight,
    },
    dateLabel: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    dateValue: {
        ...TEXT.cardTitle,
        fontSize: 18,
        color: colors.text,
    },
});

export default PhasePickerModal;
