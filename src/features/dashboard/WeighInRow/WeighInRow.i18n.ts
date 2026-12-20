import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of one weigh-in on the weight page. */
export default defineTranslations('WeighInRow', {
    en: {
        health: 'Apple Health',
        manual: 'By hand',
        bodyFat: '{{percent}} % fat',
        edit: 'Edit the weigh-in of {{date}}',
        delete: 'Delete the weigh-in of {{date}}',
    },
    de: {
        health: 'Apple Health',
        manual: 'Von Hand',
        bodyFat: '{{percent}} % Fett',
        edit: 'Wiegung vom {{date}} bearbeiten',
        delete: 'Wiegung vom {{date}} löschen',
    },
});
