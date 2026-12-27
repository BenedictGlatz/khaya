import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the tiles and lists the exercises are found through. */
export default defineTranslations('ExerciseBrowser', {
    en: {
        searchAll: 'Search all exercises', searchIn: 'Search in {{place}}', noMatch: 'No exercise found.',
        otherSports: 'Other sports', stillMissing: 'Still missing something', enough: 'Already enough', newSport: 'Sport', newSportLabel: 'New sport', planned: '{{count}} in this training',
        area_chest: 'Chest', area_back: 'Back', area_shoulders: 'Shoulders', area_arms: 'Arms', area_legs: 'Legs', area_abs: 'Abs',
        stretch_hips: 'Hips', stretch_legs: 'Legs', stretch_back: 'Back', stretch_chestShoulders: 'Chest & shoulders', stretch_arms: 'Arms', stretch_more: 'More',
        time: 'Time', reps: 'Reps', eachSide: '{{unit}}, each side',
        add: 'Add {{name}}', addMore: 'Add {{name}} once more', remove: 'Take out {{name}} once',
    },
    de: {
        searchAll: 'Alle Übungen durchsuchen', searchIn: 'In {{place}} suchen', noMatch: 'Keine Übung gefunden.',
        otherSports: 'Andere Sportarten', stillMissing: 'Hier fehlt noch etwas', enough: 'Schon genug', newSport: 'Sportart', newSportLabel: 'Neue Sportart', planned: '{{count}} in diesem Training',
        area_chest: 'Brust', area_back: 'Rücken', area_shoulders: 'Schultern', area_arms: 'Arme', area_legs: 'Beine', area_abs: 'Bauch',
        stretch_hips: 'Hüfte', stretch_legs: 'Beine', stretch_back: 'Rücken', stretch_chestShoulders: 'Brust & Schultern', stretch_arms: 'Arme', stretch_more: 'Weitere',
        time: 'Zeit', reps: 'Wiederholungen', eachSide: '{{unit}}, je Seite',
        add: '{{name}} hinzufügen', addMore: '{{name}} noch einmal hinzufügen', remove: '{{name}} einmal herausnehmen',
    },
});
