import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the rest between two sets. */
export default defineTranslations('RestBar', {
    en: { rest: 'Rest', over: 'Rest is over', extend: '+{{seconds}} s', skip: 'Skip' },
    de: { rest: 'Pause', over: 'Pause vorbei', extend: '+{{seconds}} s', skip: 'Überspringen' },
});
