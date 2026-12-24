import { defineTranslations } from '@i18n/defineTranslations';

/** The notes under the weekly sets. */
export default defineTranslations('WeeklySetsCard', {
    en: {
        beginner: 'Framed: the best range to build muscle, {{min}}–{{max}} sets a week for beginners.',
        intermediate: 'Framed: the best range to build muscle, {{min}}–{{max}} sets a week with 1–4 years of experience.',
        advanced: 'Framed: the best range to build muscle, {{min}}–{{max}} sets a week with more than 4 years of experience.',
        unknown: 'Framed: the best range to build muscle, {{min}}–{{max}} sets a week.',
        optional: 'Forearms and other leg muscles are optional, so they have no limits.',
        minimum: 'Line: the minimum to keep your muscle, {{sets}} sets a week.',
        tooFew: 'Too few',
        minimumSource: 'Minimum by',
        enterExperience: 'Enter your training experience to fit the framed range to you',
        rangeSource: 'Best range by',
        shares: 'Muscles that help count in part: a set of bench press is 1 set for the chest and 0.7 for the triceps.',
        drops: 'After the +: drop sets.',
    },
    de: {
        beginner: 'Umrandet: der beste Bereich für Muskelaufbau, für Anfänger {{min}}–{{max}} Sätze pro Woche.',
        intermediate: 'Umrandet: der beste Bereich für Muskelaufbau, mit 1–4 Jahren Erfahrung {{min}}–{{max}} Sätze pro Woche.',
        advanced: 'Umrandet: der beste Bereich für Muskelaufbau, ab 4 Jahren Erfahrung {{min}}–{{max}} Sätze pro Woche.',
        unknown: 'Umrandet: der beste Bereich für Muskelaufbau, {{min}}–{{max}} Sätze pro Woche.',
        optional: 'Unterarme und sonstige Beinmuskeln sind optional und haben keine Grenzen.',
        minimum: 'Strich: das Minimum, um deine Muskeln zu halten, {{sets}} Sätze pro Woche.',
        tooFew: 'Zu wenig',
        minimumSource: 'Minimum nach',
        enterExperience: 'Trainingserfahrung angeben, damit der umrandete Bereich zu dir passt',
        rangeSource: 'Optimale Spanne nach',
        shares: 'Helfende Muskeln zählen anteilig: 1 Satz Bankdrücken sind 1 Satz für die Brust und 0,7 für den Trizeps.',
        drops: 'Hinter dem +: Dropsätze.',
    },
});
