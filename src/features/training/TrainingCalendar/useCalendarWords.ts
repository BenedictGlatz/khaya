import type { CalendarDay } from '@core/training';
import { MONTH_KEYS, WEEKDAY_KEYS, fromLocalISODate } from '@core/utils/dates';
import type { ISODate } from '@core/storage/types';
import { useTranslations } from '@i18n/useTranslations';
import type { TranslateFunction } from '@i18n/useTranslations';
import strings from './TrainingCalendar.i18n';

/** What {@link useCalendarWords} gives. */
export interface CalendarWords {
    t: TranslateFunction<keyof typeof strings.en & string>;
    /** "Sa". */
    shortWeekday: (date: ISODate) => string;
    /** "Dienstag, 8. Dezember". */
    day: (date: ISODate) => string;
    /** "Dezember 2026". */
    month: (date: ISODate) => string;
    /** The day and how it went, for a screen reader. */
    status: (day: CalendarDay) => string;
}

/**
 * Dates and states of the training calendar in words.
 * @returns See {@link CalendarWords}
 */
export const useCalendarWords = (): CalendarWords => {
    const { t } = useTranslations(strings);
    const weekdayKey = (date: ISODate) => WEEKDAY_KEYS[fromLocalISODate(date).getDay()] ?? 'sun';
    const monthName = (date: ISODate): string => t(`common:monthLong_${MONTH_KEYS[fromLocalISODate(date).getMonth()] ?? 'jan'}`);
    const day = (date: ISODate): string => t('dayLabel', { weekday: t(`common:weekdayLong_${weekdayKey(date)}`), day: fromLocalISODate(date).getDate(), month: monthName(date) });
    return {
        t,
        day,
        shortWeekday: date => t(`common:weekday_${weekdayKey(date)}`),
        month: date => t('month', { month: monthName(date), year: fromLocalISODate(date).getFullYear() }),
        status: ({ date, status }) => (status === 'none' ? day(date) : t('dayStatus', { day: day(date), status: t(status) })),
    };
};
