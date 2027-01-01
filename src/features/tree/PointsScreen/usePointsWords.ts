import type { ISODate } from '@core/storage/types';
import { MONTH_KEYS, WEEKDAY_KEYS, fromLocalISODate } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import type { TranslateFunction } from '@i18n/useTranslations';
import strings from './PointsScreen.i18n';

/** What {@link usePointsWords} gives. */
export interface PointsWords {
    t: TranslateFunction<keyof typeof strings.en & string>;
    language: string;
    /** "Freitag, 1. Januar". */
    day: (date: ISODate) => string;
    /** "Januar 2027". */
    month: (date: ISODate) => string;
}

/**
 * The texts of the points page, with its dates in words.
 * @returns See {@link PointsWords}
 */
export const usePointsWords = (): PointsWords => {
    const { t, language } = useTranslations(strings);
    const monthName = (date: ISODate): string => t(`common:monthLong_${MONTH_KEYS[fromLocalISODate(date).getMonth()] ?? 'jan'}`);
    return {
        t,
        language,
        day: date => t('dayLabel', { weekday: t(`common:weekdayLong_${WEEKDAY_KEYS[fromLocalISODate(date).getDay()] ?? 'sun'}`), day: fromLocalISODate(date).getDate(), month: monthName(date) }),
        month: date => t('month', { month: monthName(date), year: fromLocalISODate(date).getFullYear() }),
    };
};
