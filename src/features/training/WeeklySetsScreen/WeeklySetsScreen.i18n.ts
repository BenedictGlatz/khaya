import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the page with the sets each muscle gets in a week. */
export default defineTranslations('WeeklySetsScreen', {
    en: {
        title: 'Sets per week', best: 'Optimal', trained: 'Trained', low: 'Too little',
        beyond: '{{count}} above the best range', bestRange: 'Optimal: {{min}} to {{max}} sets',
        tip_chest: 'Add an incline press: in beginners the upper chest grew more with it than with the flat bench press.',
        tip_back: 'Pulldowns and rows both hit the lats, rows also hit the middle traps harder. Plan both.',
        study: 'Study', rangeSource: 'Best range by', minimumSource: 'Minimum by',
        enterExperience: 'Enter your training experience to fit the best range to you',
        errorSave: 'The change could not be saved.',
    },
    de: {
        title: 'Sätze pro Woche', best: 'Optimal', trained: 'Trainiert', low: 'Zu wenig',
        beyond: '{{count}} über dem optimalen Bereich', bestRange: 'Optimal: {{min}} bis {{max}} Sätze',
        tip_chest: 'Nimm eine Schrägbank-Übung dazu: Bei Anfängern wuchs der obere Teil der Brust damit stärker als mit der Flachbank.',
        tip_back: 'Latzug und Rudern treffen beide den Latissimus, Rudern dazu stärker den mittleren Trapez. Plane beides.',
        study: 'Studie', rangeSource: 'Optimale Spanne nach', minimumSource: 'Minimum nach',
        enterExperience: 'Trainingserfahrung angeben, damit der optimale Bereich zu dir passt',
        errorSave: 'Die Änderung konnte nicht gespeichert werden.',
    },
});
