import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of a stretch in the workout under way. */
export default defineTranslations('StretchCard', {
    en: {
        hold_one: 'Hold for {{count}} second', hold_other: 'Hold for {{count}} seconds', reps_one: '{{count}} rep', reps_other: '{{count}} reps',
        left: 'Left', right: 'Right', set: 'Done', setLabel: '{{name}}, set {{set}}: {{side}}', timer: 'Start the timer for {{name}}',
    },
    de: {
        hold_one: '{{count}} Sekunde halten', hold_other: '{{count}} Sekunden halten', reps_one: '{{count}} Wiederholung', reps_other: '{{count}} Wiederholungen',
        left: 'Links', right: 'Rechts', set: 'Geschafft', setLabel: '{{name}}, Satz {{set}}: {{side}}', timer: 'Timer für {{name}} starten',
    },
});
