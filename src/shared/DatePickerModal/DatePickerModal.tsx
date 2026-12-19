/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { MONTH_KEYS, daysInMonth } from '@core/utils/dates';
import { pickerYears, setDatePart } from './datePickerParts';
import type { DatePart } from './datePickerParts';
import strings from './DatePickerModal.i18n';

// Alpha suffix for the tinted background of the selected entry.
const SELECTED_TINT_ALPHA = '30';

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
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
                <View style={styles.content} onStartShouldSetResponder={() => true}>
                    <Text style={styles.title}>{title}</Text>

                    <View style={styles.columns}>
                        <PickerColumn label={t('day')} options={dayOptions} selected={draft.getDate()} onSelect={change('day')} styles={styles} />
                        <PickerColumn label={t('month')} options={monthOptions} selected={draft.getMonth()} onSelect={change('month')} styles={styles} />
                        <PickerColumn label={t('year')} options={yearOptions} selected={draft.getFullYear()} onSelect={change('year')} styles={styles} />
                    </View>

                    <View style={styles.buttons}>
                        <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={onClose}>
                            <Text style={styles.cancelText}>{t('common:cancel')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity testID="date-picker-confirm" style={[styles.button, styles.confirmButton]} onPress={handleConfirm}>
                            <Text style={styles.confirmText}>{t('common:confirm')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </TouchableOpacity>
        </Modal>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        backgroundColor: colors.overlay,
    },
    content: {
        borderRadius: 16,
        padding: 20,
        width: '100%',
        maxWidth: 340,
        backgroundColor: colors.background,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 20,
        textAlign: 'center',
        color: colors.text,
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
        fontSize: 12,
        textAlign: 'center',
        marginBottom: 8,
        color: colors.textSecondary,
    },
    scroll: {
        height: 150,
        borderRadius: 8,
        backgroundColor: colors.surface,
    },
    item: {
        paddingVertical: 10,
        paddingHorizontal: 8,
        alignItems: 'center',
    },
    itemSelected: {
        backgroundColor: colors.primary + SELECTED_TINT_ALPHA,
    },
    itemText: {
        fontSize: 14,
        color: colors.text,
    },
    itemTextSelected: {
        color: colors.primaryText,
        fontWeight: '600',
    },
    buttons: {
        flexDirection: 'row',
        gap: 16,
    },
    button: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 10,
        alignItems: 'center',
    },
    cancelButton: {
        backgroundColor: colors.surface,
    },
    confirmButton: {
        backgroundColor: colors.primary,
    },
    cancelText: {
        fontSize: 16,
        color: colors.textSecondary,
    },
    confirmText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.onPrimary,
    },
});

export default DatePickerModal;
