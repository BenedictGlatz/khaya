import { useTranslations } from '@i18n/useTranslations';
import common from '@i18n/common.i18n';
import { formatClockTime } from '@core/calculations';
import { WEEKDAY_KEYS, toLocalISODate } from '@core/utils/dates';

/**
 * Names a moment by its clock time, with the weekday in front when it is not today.
 * @returns The function that names one, such as "22:35" or "We 01:10"
 */
export const useMomentLabel = (): ((moment: Date) => string) => {
    const { t } = useTranslations(common);
    return moment => {
        const time = formatClockTime(moment);
        if (toLocalISODate(moment) === toLocalISODate(new Date())) return time;
        return `${t(`common:weekday_${WEEKDAY_KEYS[moment.getDay()] ?? 'mon'}`)} ${time}`;
    };
};
