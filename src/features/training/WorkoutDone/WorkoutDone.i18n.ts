import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of "Done!" after a workout. */
export default defineTranslations('WorkoutDone', {
    en: {
        title: 'Done!', goOn: 'On to the tree', back: 'Back to the workout',
        sets_one: '{{count}} set', sets_other: '{{count}} sets', minutes_one: '{{count}} minute', minutes_other: '{{count}} minutes', setsIn: '{{sets}} in {{minutes}}',
    },
    de: {
        title: 'Geschafft!', goOn: 'Weiter zum Baum', back: 'Zurück zum Training',
        sets_one: '{{count}} Satz', sets_other: '{{count}} Sätze', minutes_one: '{{count}} Minute', minutes_other: '{{count}} Minuten', setsIn: '{{sets}} in {{minutes}}',
    },
});
