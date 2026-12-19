/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { MONTH_KEYS, daysInMonth } from '@core/utils/dates';
import { pickerYears, setDatePart } from './datePickerParts';
import type { DatePart } from './datePickerParts';
import strings from './DatePickerModal.i18n';
import Dialog from '@shared/Dialog';
import Button from '@shared/Button';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';

// Three narrow columns: narrower than a dialog with text.
const PICKER_MAX_WIDTH = 360;

type Styles = ReturnType<typeof createStyles>;

/** Props of {@link DatePickerModal}. */
export interface DatePickerModalProps {
    visible: boolean;
    title: string;
    /** The date the picker opens on. */
    selectedDate: Date;
    /** Called with the picked date when the user confirms. */
    onConfirm: (date: Date) => void;
    onClose: () => void;
    /** The years to offer, in the order shown; by default a few around today. */
    years?: readonly number[];
}

interface PickerColumnProps {
    label: string;
    options: { value: number; label: string }[];
    selected: number;
    onSelect: (value: number) => void;
    styles: Styles;
}

// One scrolling column of the picker: days, months or years. When it opens it
// scrolls the selected entry into view once (a birthday year can be far down the
// list); after that it stays where the user scrolls it.
const PickerColumn = ({ label, options, selected, onSelect, styles }: PickerColumnProps): ReactElement => {
    const scrollRef = useRef<ScrollView>(null);
    const hasScrolledToSelected = useRef(false);

    const scrollToSelected = (event: LayoutChangeEvent): void => {
        if (hasScrolledToSelected.current) return;
        hasScrolledToSelected.current = true;
        // Leave one entry above the selected one visible.
        const { y, height } = event.nativeEvent.layout;
        scrollRef.current?.scrollTo({ y: Math.max(0, y - height), animated: false });
    };

    return (
        <View style={styles.column}>
            <Text style={styles.columnLabel}>{label}</Text>
            <ScrollView ref={scrollRef} style={styles.scroll} showsVerticalScrollIndicator={false}>
                {options.map(option => {
                    const isSelected = option.value === selected;
                    return (
                        <TouchableOpacity
                            key={option.value}
                            style={[styles.item, isSelected ? styles.itemSelected : null]}
                            onPress={() => onSelect(option.value)}
                            onLayout={isSelected ? scrollToSelected : undefined}
                            accessibilityRole="button"
                            accessibilityState={{ selected: isSelected }}
                        >
                            <Text style={[styles.itemText, isSelected ? styles.itemTextSelected : null]}>{option.label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );
};

/**
 * A dialog picking a date from day, month and year columns. Nothing changes
 * until the user confirms.
 * @param props - Component props, see {@link DatePickerModalProps}
 * @returns The rendered dialog
 */
const DatePickerModal = ({ visible, title, selectedDate, onConfirm, onClose, years }: DatePickerModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    // The date being picked. It starts over from `selectedDate` each time the
    // dialog opens; adjusted while rendering rather than in an effect.
    const [draft, setDraft] = useState(selectedDate);
    const openedOn = visible ? selectedDate.getTime() : null;
    const [filledFor, setFilledFor] = useState<number | null>(null);
    if (openedOn !== filledFor) {
        setFilledFor(openedOn);
        if (openedOn !== null) setDraft(selectedDate);
    }

    const change = (part: DatePart) => (value: number): void => setDraft(current => setDatePart(current, part, value));

    const dayOptions = [];
    for (let day = 1; day <= daysInMonth(draft.getFullYear(), draft.getMonth()); day += 1) {
        dayOptions.push({ value: day, label: String(day) });
    }
    const monthOptions = MONTH_KEYS.map((key, index) => ({ value: index, label: t(`common:month_${key}`) }));
    const yearOptions = (years ?? pickerYears(draft, new Date())).map(year => ({ value: year, label: String(year) }));

    const handleConfirm = (): void => {
        onConfirm(draft);
        onClose();
    };

    return (
        <Dialog visible={visible} onClose={onClose} title={title} style={styles.dialog}>
            <View style={styles.columns}>
                <PickerColumn label={t('day')} options={dayOptions} selected={draft.getDate()} onSelect={change('day')} styles={styles} />
                <PickerColumn label={t('month')} options={monthOptions} selected={draft.getMonth()} onSelect={change('month')} styles={styles} />
                <PickerColumn label={t('year')} options={yearOptions} selected={draft.getFullYear()} onSelect={change('year')} styles={styles} />
            </View>

            <View style={styles.buttons}>
                <Button compact variant="secondary" title={t('common:cancel')} onPress={onClose} style={styles.button} />
                <Button compact title={t('common:confirm')} onPress={handleConfirm} testID="date-picker-confirm" style={styles.button} />
            </View>
        </Dialog>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    dialog: {
        maxWidth: PICKER_MAX_WIDTH,
    },
    columns: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    column: {
        flex: 1,
        marginHorizontal: 4,
    },
    columnLabel: {
        ...TEXT.label,
        textAlign: 'center',
        marginBottom: 8,
        color: colors.textSecondary,
    },
    scroll: {
        height: 150,
        borderRadius: 16,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceLight,
    },
    item: {
        paddingVertical: 10,
        paddingHorizontal: 8,
        alignItems: 'center',
    },
    itemSelected: {
        backgroundColor: colors.primarySoft,
    },
    itemText: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 15,
        color: colors.text,
    },
    itemTextSelected: {
        fontFamily: FONT_FAMILY.body800,
        color: colors.primaryText,
    },
    buttons: {
        flexDirection: 'row',
        gap: 10,
    },
    button: {
        flex: 1,
    },
});

export default DatePickerModal;
