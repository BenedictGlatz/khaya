import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the dashboard's Today card. */
export default defineTranslations('TodayCard', {
    en: {
        title: 'Today',
        nextMeal: 'Next meal',
        allDone: 'All meals checked off. Nice work.',
        nothingPlanned: 'Nothing planned for today yet.',
        markEaten: 'Mark {{meal}} as eaten',
        countedAsPlanned: 'As planned',
    },
    de: {
        title: 'Heute',
        nextMeal: 'Nächste Mahlzeit',
        allDone: 'Alle Mahlzeiten abgehakt. Gut gemacht.',
        nothingPlanned: 'Für heute ist noch nichts geplant.',
        markEaten: '{{meal}} als gegessen markieren',
        countedAsPlanned: 'Nach Plan',
    },
});
