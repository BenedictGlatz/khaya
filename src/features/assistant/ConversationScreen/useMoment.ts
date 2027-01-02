import { daysBetween } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import strings from './ConversationScreen.i18n';

/**
 * Writes when something was said.
 * @returns Makes the text from the time in milliseconds, such as 'Today, 07:12' or 'Fri, 1 January, 21:40'
 */
export const useMoment = (): ((at: number) => string) => {
    const { t, language } = useTranslations(strings);
    return at => {
        const date = new Date(at);
        const ago = daysBetween(date, new Date());
        const day = ago === 0 ? t('today') : ago === 1 ? t('yesterday') : date.toLocaleDateString(language, { weekday: 'short', day: 'numeric', month: 'long' });
        return t('moment', { day, time: date.toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' }) });
    };
};
