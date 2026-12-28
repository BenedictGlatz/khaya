import { defineTranslations } from '@i18n/defineTranslations';

/** The hint about two trainings in a row that demand the same muscle. `your_…` names the body part inside the sentence. */
export default defineTranslations('BackToBackNote', {
    en: {
        weekdays: '{{firstDay}} {{first}}, {{secondDay}} {{second}}: {{muscle}} could still be tired then.',
        rhythm: '{{first}}, then {{second}} the day after: {{muscle}} could still be tired then.',
        close: 'Close, does not come back',
        your_chest: 'your chest', your_back: 'your back', your_shoulders: 'your shoulders', your_biceps: 'your biceps', your_triceps: 'your triceps', your_forearms: 'your forearms',
        your_abs: 'your abs', your_quads: 'your quads', your_hamstrings: 'your hamstrings', your_glutes: 'your glutes', your_otherLegs: 'your calves',
    },
    de: {
        weekdays: '{{firstDay}} {{first}}, {{secondDay}} {{second}}: {{muscle}} dann noch müde sein.',
        rhythm: '{{first}}, am Tag danach {{second}}: {{muscle}} dann noch müde sein.',
        close: 'Schließen, kommt nicht wieder',
        your_chest: 'Deine Brust könnte', your_back: 'Dein Rücken könnte', your_shoulders: 'Deine Schultern könnten', your_biceps: 'Dein Bizeps könnte', your_triceps: 'Dein Trizeps könnte', your_forearms: 'Deine Unterarme könnten',
        your_abs: 'Dein Bauch könnte', your_quads: 'Deine vorderen Oberschenkel könnten', your_hamstrings: 'Deine hinteren Oberschenkel könnten', your_glutes: 'Dein Gesäß könnte', your_otherLegs: 'Deine Waden könnten',
    },
});
