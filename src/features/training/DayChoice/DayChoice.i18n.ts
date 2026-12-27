import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the choice of a day's trainings. */
export default defineTranslations('DayChoice', {
    en: { create: 'Create training', close: '{{day}}, close the choice', restAfter: 'Rest after it', lessRest: 'One rest day less', moreRest: 'One rest day more' },
    de: { create: 'Training erstellen', close: '{{day}}, Auswahl schließen', restAfter: 'Pause danach', lessRest: 'Ein Pausentag weniger', moreRest: 'Ein Pausentag mehr' },
});
