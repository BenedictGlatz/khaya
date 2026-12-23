import { defineTranslations } from '@i18n/defineTranslations';

/** The notes under the weekly sets. */
export default defineTranslations('WeeklySetsCard', {
    en: {
        range: 'Framed: {{min}}–{{max}} sets a week, the best range to build muscle. For the legs it holds for each muscle.',
        rangeSource: 'Best range by {{source}}',
        shares: 'Muscles that help count in part: a set of bench press is 1 set for the chest and 0.7 for the triceps.',
        drops: 'After the +: drop sets.',
    },
    de: {
        range: 'Umrandet: {{min}}–{{max}} Sätze pro Woche, der beste Bereich für Muskelaufbau. Bei den Beinen gilt er je Muskel.',
        rangeSource: 'Optimale Spanne nach {{source}}',
        shares: 'Helfende Muskeln zählen anteilig: 1 Satz Bankdrücken sind 1 Satz für die Brust und 0,7 für den Trizeps.',
        drops: 'Hinter dem +: Dropsätze.',
    },
});
