import React from 'react';
import type { ReactElement } from 'react';
import Dialog from '@shared/Dialog';
import Button from '@shared/Button';
import type { ISODate } from '@core/storage/types';
import { fromLocalISODate } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import common from '@i18n/common.i18n';
import MonthCalendar from '@features/diet/MonthCalendar';

// Room between the month and the close button.
const CLOSE_SPACING = { marginTop: 12 };

/** Props of {@link CalendarModal}. */
export interface CalendarModalProps {
    visible: boolean;
    /** The weekday the grid starts on, 0 = Sunday. */
    weekStartDay: number;
    /** The selected date, which also picks the month the calendar opens on. */
    selectedDate: ISODate;
    todayDate: ISODate;
    /** Called with the tapped date; the dialog closes itself. */
    onSelectDate: (date: ISODate) => void;
    onClose: () => void;
}

/**
 * The month calendar in a dialog, for jumping to any day of the planner.
 * @param props - Component props, see {@link CalendarModalProps}
 * @returns The rendered dialog
 */
const CalendarModal = ({ visible, weekStartDay, selectedDate, todayDate, onSelectDate, onClose }: CalendarModalProps): ReactElement => {
    const { t } = useTranslations(common);
    const selected = fromLocalISODate(selectedDate);

    const handleSelect = (date: ISODate): void => {
        onSelectDate(date);
        onClose();
    };

    return (
        <Dialog visible={visible} onClose={onClose}>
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
            <Button compact variant="secondary" title={t('common:close')} onPress={onClose} style={CLOSE_SPACING} />
        </Dialog>
    );
};

export default CalendarModal;
