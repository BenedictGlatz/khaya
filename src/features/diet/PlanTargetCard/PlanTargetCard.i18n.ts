import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the planner's target card. */
export default defineTranslations('PlanTargetCard', {
    en: {
        day: 'Daily goal',
        week: 'Weekly goal',
        ofTarget: 'of {{target}} kcal',
        ofTargetAverage: 'of {{target}} kcal on average',
        onTarget: 'On target',
        open: '{{amount}} kcal to go',
        over: '{{amount}} kcal too much',
        overPerDay: '{{amount}} kcal too much a day',
        tickDay: 'Tick off day',
        untickDay: 'Reopen day',
        tickWeek: 'Tick off week',
        untickWeek: 'Reopen week',
        refeed: 'Refeed day',
        micronutrients: 'Vitamins and minerals',
    },
    de: {
        day: 'Tagesziel',
        week: 'Wochenziel',
        ofTarget: 'von {{target}} kcal',
        ofTargetAverage: 'von {{target}} kcal im Schnitt',
        onTarget: 'Im Ziel',
        open: '{{amount}} kcal offen',
        over: '{{amount}} kcal zu viel',
        overPerDay: '{{amount}} kcal zu viel pro Tag',
        tickDay: 'Tag abhaken',
        untickDay: 'Tag wieder öffnen',
        tickWeek: 'Woche abhaken',
        untickWeek: 'Woche wieder öffnen',
        refeed: 'Refeed-Tag',
        micronutrients: 'Vitamine und Mineralstoffe',
    },
});
