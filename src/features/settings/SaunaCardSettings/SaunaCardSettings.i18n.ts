import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the sauna card's own settings, under its row in the cards on Start. */
export default defineTranslations('SaunaCardSettings', {
    en: {
        usual: 'Usual session',
        usualHint: 'All rounds together, without the breaks. The water goal grows with time and heat, as a rule of thumb.',
        everyWeek: 'Every week on',
        everyWeekHint: 'On by itself on these days. You can switch it off on the card.',
    },
    de: {
        usual: 'Üblicher Saunagang',
        usualHint: 'Alle Gänge zusammen, ohne die Pausen. Mit Dauer und Hitze wächst das Wasserziel, als Faustregel.',
        everyWeek: 'Jede Woche am',
        everyWeekHint: 'An diesen Tagen von selbst an. Auf der Karte kannst du es ausschalten.',
    },
});
