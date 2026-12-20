import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the smart calorie target's note on Start. */
export default defineTranslations('SmartTargetNote', {
    en: {
        title: 'Smart calorie target',
        pace: 'Your weight moved {{actual}} kg a week; your phase aims at {{expected}} kg.',
        lowerQuestion: 'Lower your daily target by {{kcal}} kcal?',
        raiseQuestion: 'Raise your daily target by {{kcal}} kcal?',
        lowered: 'Your daily target went down by {{kcal}} kcal.',
        raised: 'Your daily target went up by {{kcal}} kcal.',
        stress: 'Your last week was stressful, and stress makes the body hold water. The target stays as it is until the trend is clear again.',
        apply: 'Change',
        notNow: 'Not now',
        gotIt: 'Got it',
    },
    de: {
        title: 'Smartes Kalorienziel',
        pace: 'Dein Gewicht hat sich um {{actual}} kg pro Woche verändert; deine Phase zielt auf {{expected}} kg.',
        lowerQuestion: 'Tagesziel um {{kcal}} kcal senken?',
        raiseQuestion: 'Tagesziel um {{kcal}} kcal erhöhen?',
        lowered: 'Dein Tagesziel ist um {{kcal}} kcal gesunken.',
        raised: 'Dein Tagesziel ist um {{kcal}} kcal gestiegen.',
        stress: 'Deine letzte Woche war stressig, und Stress lässt den Körper Wasser speichern. Das Ziel bleibt, bis der Trend wieder klar ist.',
        apply: 'Ändern',
        notNow: 'Nicht jetzt',
        gotIt: 'Verstanden',
    },
});
