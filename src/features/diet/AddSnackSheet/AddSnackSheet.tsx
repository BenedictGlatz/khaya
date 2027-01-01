import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import type { ISODate } from '@core/storage/types';
import { formatDateRange } from '@core/calculations';
import { formatDayMonthYear, fromLocalISODate } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import BottomSheet from '@shared/BottomSheet';
import SegmentedControl from '@shared/SegmentedControl';
import SheetEntry from '@shared/SheetEntry';
import SheetHeader from '@shared/SheetHeader';
import { CalendarIcon, PlusIcon } from '@shared/icons';
import strings from './AddSnackSheet.i18n';

const MEALS = ['breakfast', 'lunch', 'dinner'] as const;
type MainMeal = typeof MEALS[number];

/** Props of {@link AddSnackSheet}. */
export interface AddSnackSheetProps {
    visible: boolean;
    /** The day the planner shows. */
    date: ISODate;
    /** The days of the week it shows. */
    weekDates: readonly ISODate[];
    /** Called with the days that get a new snack, and the meal it comes after. */
    onAdd: (dates: readonly ISODate[], after: MainMeal) => void;
    onClose: () => void;
}

/**
 * Asks which meal a new snack comes after, dinner at first, and whether it is for the shown day only or for every day of the
 * shown week (#367). A snack is always deleted day by day.
 * @param props - Component props, see {@link AddSnackSheetProps}
 * @returns The sheet
 */
const AddSnackSheet = ({ visible, date, weekDates, onAdd, onClose }: AddSnackSheetProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const [after, setAfter] = useState<MainMeal>('dinner');
    const [wasVisible, setWasVisible] = useState(false);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) setAfter('dinner');
    }
    return (
        <BottomSheet visible={visible} onClose={onClose} testID="add-snack-sheet">
            <SheetHeader title={t('title')} onClose={onClose} />
            <View style={styles.list}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>{t('after')}</Text>
                <SegmentedControl
                    options={MEALS.map(meal => ({ value: meal, label: t(meal), testID: `add-snack-after-${meal}` }))}
                    selected={after}
                    onSelect={setAfter}
                    stretch
                />
                <SheetEntry
                    title={t('thisDay')}
                    subtitle={formatDayMonthYear(fromLocalISODate(date))}
                    icon={<PlusIcon color={colors.onPrimary} size={22} strokeWidth={2.4} />}
                    onPress={() => onAdd([date], after)}
                    testID="add-snack-day"
                />
                <SheetEntry
                    title={t('wholeWeek')}
                    subtitle={formatDateRange([...weekDates])}
                    icon={<CalendarIcon color={colors.onPrimary} />}
                    onPress={() => onAdd(weekDates, after)}
                    testID="add-snack-week"
                />
            </View>
        </BottomSheet>
    );
};

const styles = StyleSheet.create({
    label: {
        ...TEXT.label,
        marginBottom: -4,
    },
    list: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 4,
        gap: 12,
    },
});

export default AddSnackSheet;
