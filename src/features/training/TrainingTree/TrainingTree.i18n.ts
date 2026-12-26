import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the training tree. */
export default defineTranslations('TrainingTree', {
    en: {
        yesterday: 'Yesterday', today: 'Today', tomorrow: 'Tomorrow', restDay: 'Rest day',
        start: 'Start {{name}}', goOn: 'Continue {{name}}', trainAnyway: 'Train anyway',
        done: '{{name}} done', logYesterday: 'Log {{name}} for yesterday',
        doneRow: '{{when}}: {{name}}, done', openRow: '{{when}}: {{name}}',
    },
    de: {
        yesterday: 'Gestern', today: 'Heute', tomorrow: 'Morgen', restDay: 'Ruhetag',
        start: '{{name}} starten', goOn: '{{name}} fortsetzen', trainAnyway: 'Trotzdem trainieren',
        done: '{{name}} erledigt', logYesterday: '{{name}} für gestern nachtragen',
        doneRow: '{{when}}: {{name}}, geschafft', openRow: '{{when}}: {{name}}',
    },
});
