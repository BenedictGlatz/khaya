import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of what the AI chat costs, in its settings. */
export default defineTranslations('AiSpending', {
    en: {
        title: 'Costs',
        month: 'This month',
        monthHint: 'On this device',
        about: 'about {{amount}}',
        below: 'below {{amount}}',
        unknown: 'unknown',
        noPrices: 'Answers for which the provider tells no price are not counted.',
        limit: 'Monthly limit',
        limitHint: 'A reminder, it blocks nothing',
        off: 'Off',
        less: 'Lower the limit',
        more: 'Raise the limit',
    },
    de: {
        title: 'Kosten',
        month: 'Diesen Monat',
        monthHint: 'Auf diesem Gerät',
        about: 'etwa {{amount}}',
        below: 'unter {{amount}}',
        unknown: 'unbekannt',
        noPrices: 'Antworten, für die der Anbieter keinen Preis nennt, zählen nicht mit.',
        limit: 'Monatslimit',
        limitHint: 'Ein Hinweis, keine Sperre',
        off: 'Aus',
        less: 'Limit senken',
        more: 'Limit erhöhen',
    },
});
