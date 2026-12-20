import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import BottomSheet from '@shared/BottomSheet';
import SheetHeader from '@shared/SheetHeader';
import Button from '@shared/Button';
import type { ISODate } from '@core/storage/types';
import { fromLocalISODate } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import { PAGE_PADDING } from '@theme/surfaces';
import MonthCalendar from '@features/diet/MonthCalendar';
import strings from './CalendarModal.i18n';

/** Props of {@link CalendarModal}. */
export interface CalendarModalProps {
    visible: boolean;
    /** The weekday the grid starts on, 0 = Sunday. */
    weekStartDay: number;
    /** The selected date, which also picks the month the calendar opens on. */
    selectedDate: ISODate;
    todayDate: ISODate;
    /** Called with the tapped date; the sheet closes itself. */
    onSelectDate: (date: ISODate) => void;
    onClose: () => void;
}

/**
 * The month calendar in a sheet from the bottom (#243), for jumping to any day
 * of the planner, with a button back to today.
 * @param props - Component props, see {@link CalendarModalProps}
 * @returns The sheet
 */
const CalendarModal = ({ visible, weekStartDay, selectedDate, todayDate, onSelectDate, onClose }: CalendarModalProps): ReactElement => {
    const { t } = useTranslations(strings);
    const selected = fromLocalISODate(selectedDate);

    const handleSelect = (date: ISODate): void => {
        onSelectDate(date);
        onClose();
    };

    return (
        <BottomSheet visible={visible} onClose={onClose} testID="calendar-sheet">
            <SheetHeader title={t('title')} onClose={onClose} />
            <View style={styles.body}>
                {/* Mounted only while open, so it opens on the selected month every time. */}
                {visible ? (
                    <MonthCalendar
                        initialMonth={selected.getMonth()}
                        initialYear={selected.getFullYear()}
                        weekStartDay={weekStartDay}
                        selectedDate={selectedDate}
                        todayDate={todayDate}
                        onSelectDate={handleSelect}
                    />
                ) : null}
                <Button variant="secondary" title={t('today')} onPress={() => handleSelect(todayDate)} testID="calendar-today" />
            </View>
        </BottomSheet>
    );
};

const styles = StyleSheet.create({
    body: { paddingHorizontal: PAGE_PADDING, gap: 16 },
});

export default CalendarModal;
