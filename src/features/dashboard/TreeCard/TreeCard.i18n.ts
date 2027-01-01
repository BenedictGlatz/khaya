import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Start's tree card and its tile. The names of the trees and stages are in TreeScene.i18n.ts. */
export default defineTranslations('TreeCard', {
    en: {
        title: 'Tree',
        question: 'Which seed is yours?',
        explanation: 'Good days give points, and points make your tree grow.',
        choose: 'Choose a seed',
        waiting_one: '{{count}} point waiting',
        waiting_other: '{{count}} points waiting',
        seed: 'Seed',
        todayPoints_one: 'Today {{count}} point',
        todayPoints_other: 'Today {{count}} points',
        open: 'Look at the tree',
        openPoints: 'Points of the month',
    },
    de: {
        title: 'Baum',
        question: 'Welche Saat ist deine?',
        explanation: 'Gute Tage geben Punkte, und mit Punkten wächst dein Baum.',
        choose: 'Saat wählen',
        waiting_one: '{{count}} Punkt wartet',
        waiting_other: '{{count}} Punkte warten',
        seed: 'Saat',
        todayPoints_one: 'Heute {{count}} Punkt',
        todayPoints_other: 'Heute {{count}} Punkte',
        open: 'Baum ansehen',
        openPoints: 'Punkte im Monat',
    },
});
