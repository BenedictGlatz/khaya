/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { MONTH_KEYS, daysInMonth } from '@core/utils/dates';
import { notBefore, pickerYears, setDatePart } from './datePickerParts';
import type { DatePart } from './datePickerParts';
import strings from './DatePickerModal.i18n';
import Dialog from '@shared/Dialog';
import Button from '@shared/Button';
import { CalendarIcon } from '@shared/icons';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';

// Three narrow columns: narrower than a dialog with text.
const PICKER_MAX_WIDTH = 360;
// The wheels: one entry this high, five in view, the chosen one in the middle row.
const ITEM_HEIGHT = 44;
const VISIBLE_ROWS = 5;
const ROWS_ABOVE_MIDDLE = Math.floor(VISIBLE_ROWS / 2);
// A wheel settles on the entry in the middle once it has stood still this long.
const SETTLE_MS = 140;
// How bright an entry is by its distance from the chosen one: the chosen, its neighbours, the rest.
const ROW_OPACITY = [1, 0.7, 0.4] as const;
const FAR_ROW_OPACITY = 0.25;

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
    /** The first day that can be picked; an earlier one turns to it. */
    earliest?: Date;
}

interface PickerColumnProps {
    label: string;
    options: { value: number; label: string }[];
    selected: number;
    onSelect: (value: number) => void;
    styles: Styles;
}

// One wheel of the picker: days, months or years. The chosen entry sits in the middle row, over
// the highlight; a tap on another entry chooses it and turns the wheel to it, and a wheel turned
// by the finger chooses the entry it comes to rest on in the middle.
const PickerColumn = ({ label, options, selected, onSelect, styles }: PickerColumnProps): ReactElement => {
    const scrollRef = useRef<ScrollView>(null);
    const offset = useRef(0);
    const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const selectedIndex = Math.max(0, options.findIndex(option => option.value === selected));
    // The latest props, for the timer that settles the wheel after a turn.
    const latest = useRef({ options, selected, onSelect });
    latest.current = { options, selected, onSelect };

    const turnTo = (index: number, animated: boolean): void => {
        offset.current = index * ITEM_HEIGHT;
        scrollRef.current?.scrollTo({ y: index * ITEM_HEIGHT, animated });
    };

    // The chosen entry moves to the middle: after a tap, and when it changes by itself (a day
    // that a shorter month does not have).
    useEffect(() => {
        if (Math.abs(offset.current - selectedIndex * ITEM_HEIGHT) > 1) turnTo(selectedIndex, true);
    }, [selectedIndex]);
    useEffect(() => () => {
        if (settleTimer.current) clearTimeout(settleTimer.current);
    }, []);

    const settle = (): void => {
        const { options: entries, selected: chosen, onSelect: choose } = latest.current;
        const index = Math.min(entries.length - 1, Math.max(0, Math.round(offset.current / ITEM_HEIGHT)));
        const entry = entries[index];
        if (entry && entry.value !== chosen) choose(entry.value);
        turnTo(index, true);
    };

    const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>): void => {
        offset.current = event.nativeEvent.contentOffset.y;
        if (settleTimer.current) clearTimeout(settleTimer.current);
        settleTimer.current = setTimeout(settle, SETTLE_MS);
    };

    return (
        <ScrollView
            ref={scrollRef}
            style={styles.wheel}
            contentContainerStyle={styles.wheelContent}
            showsVerticalScrollIndicator={false}
            onLayout={() => turnTo(selectedIndex, false)}
            onScroll={handleScroll}
            scrollEventThrottle={32}
            accessibilityLabel={label}
        >
            {options.map((option, index) => {
                const distance = Math.abs(index - selectedIndex);
                const isSelected = distance === 0;
                return (
                    <TouchableOpacity
                        key={option.value}
                        style={[styles.item, { opacity: ROW_OPACITY[distance] ?? FAR_ROW_OPACITY }]}
                        onPress={() => onSelect(option.value)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                    >
                        <Text style={[styles.itemText, isSelected ? styles.itemTextSelected : null]}>{option.label}</Text>
                    </TouchableOpacity>
                );
            })}
        </ScrollView>
    );
};

/**
 * A dialog picking a date from three wheels, day, month and year (#243), the chosen date in a
 * highlight across them. Nothing changes until the user confirms.
 * @param props - Component props, see {@link DatePickerModalProps}
 * @returns The rendered dialog
 */
const DatePickerModal = ({ visible, title, selectedDate, onConfirm, onClose, years, earliest }: DatePickerModalProps): ReactElement => {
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
        if (openedOn !== null) setDraft(notBefore(selectedDate, earliest));
    }

    const change = (part: DatePart) => (value: number): void => setDraft(current => notBefore(setDatePart(current, part, value), earliest));

    // The wheels hold nothing before the earliest date.
    const isFirstYear = earliest !== undefined && draft.getFullYear() === earliest.getFullYear();
    const firstMonth = isFirstYear ? earliest.getMonth() : 0;
    const firstDay = isFirstYear && draft.getMonth() === firstMonth ? earliest.getDate() : 1;
    const dayOptions = [];
    for (let day = firstDay; day <= daysInMonth(draft.getFullYear(), draft.getMonth()); day += 1) {
        dayOptions.push({ value: day, label: String(day) });
    }
    const monthOptions = MONTH_KEYS.map((key, index) => ({ value: index, label: t(`common:month_${key}`) })).filter(month => month.value >= firstMonth);
    const yearOptions = (years ?? pickerYears(draft, new Date())).filter(year => !earliest || year >= earliest.getFullYear()).map(year => ({ value: year, label: String(year) }));

    const handleConfirm = (): void => {
        onConfirm(draft);
        onClose();
    };

    return (
        <Dialog visible={visible} onClose={onClose} title={title} icon={<CalendarIcon color={colors.primaryText} />} style={styles.dialog}>
            <View style={styles.labels}>
                <Text style={styles.columnLabel}>{t('day')}</Text>
                <Text style={styles.columnLabel}>{t('month')}</Text>
                <Text style={styles.columnLabel}>{t('year')}</Text>
            </View>
            <View style={styles.wheels}>
                {/* The highlight behind the middle row, across all three wheels */}
                <View style={styles.highlight} pointerEvents="none" />
                <PickerColumn label={t('day')} options={dayOptions} selected={draft.getDate()} onSelect={change('day')} styles={styles} />
                <PickerColumn label={t('month')} options={monthOptions} selected={draft.getMonth()} onSelect={change('month')} styles={styles} />
                <PickerColumn label={t('year')} options={yearOptions} selected={draft.getFullYear()} onSelect={change('year')} styles={styles} />
            </View>

            <View style={styles.buttons}>
                <Button variant="secondary" title={t('common:cancel')} onPress={onClose} style={styles.button} />
                <Button title={t('common:confirm')} onPress={handleConfirm} testID="date-picker-confirm" style={styles.button} />
            </View>
        </Dialog>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    dialog: {
        maxWidth: PICKER_MAX_WIDTH,
    },
    labels: {
        flexDirection: 'row',
        marginBottom: 4,
    },
    columnLabel: {
        ...TEXT.label,
        flex: 1,
        textAlign: 'center',
        color: colors.textSecondary,
    },
    wheels: {
        flexDirection: 'row',
        height: ITEM_HEIGHT * VISIBLE_ROWS,
        marginBottom: 20,
    },
    highlight: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: ITEM_HEIGHT * ROWS_ABOVE_MIDDLE,
        height: ITEM_HEIGHT,
        borderRadius: 16,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.primary,
        backgroundColor: colors.primarySoft,
    },
    wheel: {
        flex: 1,
    },
    // Room above the first entry and below the last, so each can turn to the middle row.
    wheelContent: {
        paddingVertical: ITEM_HEIGHT * ROWS_ABOVE_MIDDLE,
    },
    item: {
        height: ITEM_HEIGHT,
        alignItems: 'center',
        justifyContent: 'center',
    },
    itemText: {
        fontFamily: FONT_FAMILY.display600,
        fontSize: 18,
        color: colors.text,
    },
    itemTextSelected: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 21,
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
