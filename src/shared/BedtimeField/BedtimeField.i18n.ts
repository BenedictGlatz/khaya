import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the field for the usual bedtime. */
export default defineTranslations('BedtimeField', {
    en: {
        label: 'Bedtime',
        hint: 'One time for all days: a steady rhythm counts most, also at the weekend.',
        choose: 'Choose a time',
        invalid: 'A time such as 23:00',
    },
    de: {
        label: 'Bettzeit',
        hint: 'Eine Zeit für alle Tage: Ein fester Rhythmus zählt am meisten, auch am Wochenende.',
        choose: 'Uhrzeit wählen',
        invalid: 'Eine Uhrzeit wie 23:00',
    },
});
