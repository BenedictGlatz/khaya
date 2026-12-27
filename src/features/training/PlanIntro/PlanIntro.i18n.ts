import { defineTranslations } from '@i18n/defineTranslations';

/** What the chameleon says in the introduction to the training plan. */
export default defineTranslations('PlanIntro', {
    en: {
        flow: 'How do you train?', flowMore: 'On fixed weekdays or in a rhythm.',
        day: 'Tap a day', dayMore: 'One you want to train on.',
        create: 'Create a training', createMore: 'It becomes day 1 of your rhythm.',
        exercises: 'Add exercises', exercisesMore: 'As many as you like.',
        muscles: 'Is that enough?', musclesMore: 'Here you see which muscles are still missing, and get suggestions.',
        keys: 'The days are keys now', keysMore: 'Tap the day to choose, tap the training to edit it.',
        skip: 'Skip', understood: 'Got it', step: 'Introduction, step {{number}} of {{all}}', hint: 'What is new',
    },
    de: {
        flow: 'Wie trainierst du?', flowMore: 'An festen Wochentagen oder in einem Rhythmus.',
        day: 'Tippe auf einen Tag', dayMore: 'An dem Tag möchtest du trainieren.',
        create: 'Erstelle ein Training', createMore: 'Es wird Tag 1 deines Rhythmus.',
        exercises: 'Füge Übungen hinzu', exercisesMore: 'So viele, wie du möchtest.',
        muscles: 'Reicht das schon?', musclesMore: 'Hier siehst du, welche Muskeln noch fehlen, und bekommst Vorschläge.',
        keys: 'Die Tage sind jetzt Tasten', keysMore: 'Tippe auf den Tag zum Auswählen, auf das Training zum Bearbeiten.',
        skip: 'Überspringen', understood: 'Alles klar', step: 'Einführung, Schritt {{number}} von {{all}}', hint: 'Was neu ist',
    },
});
