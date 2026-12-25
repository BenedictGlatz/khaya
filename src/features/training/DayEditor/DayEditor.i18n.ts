import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the training day's form. */
export default defineTranslations('DayEditor', {
    en: {
        editDay: 'Training day', name: 'Name', exercises: 'Exercises', addExercises: 'Add exercises', done: 'Done', start: 'Start workout', log: 'Done', continue: 'Continue workout',
        empty: 'No exercises yet.', dragHint: 'Hold an exercise to move it.', unknown: 'Deleted exercise', errorName: 'Please give the day a name.',
        weekdays: 'Weekdays', weekdaysHint: 'On these days the training card on Start leads here.', takenHint: 'A dot: another training has this day; a tap moves it here.',
        rhythm: 'Rhythm', restAfter: 'Rest days after it', lessRest: 'One rest day less', moreRest: 'One rest day more', place: 'Place', earlier: 'Earlier', later: 'Later',
    },
    de: {
        editDay: 'Trainingstag', name: 'Name', exercises: 'Übungen', addExercises: 'Übungen hinzufügen', done: 'Fertig', start: 'Starten', log: 'Erledigt', continue: 'Training fortsetzen',
        empty: 'Noch keine Übungen.', dragHint: 'Zum Sortieren eine Übung halten und ziehen.', unknown: 'Gelöschte Übung', errorName: 'Bitte gib dem Tag einen Namen.',
        weekdays: 'Wochentage', weekdaysHint: 'An diesen Tagen führt die Trainingskarte auf Start hierher.', takenHint: 'Mit Punkt: Der Tag gehört einem anderen Training, ein Tipp verschiebt ihn hierher.',
        rhythm: 'Rhythmus', restAfter: 'Pausentage danach', lessRest: 'Ein Pausentag weniger', moreRest: 'Ein Pausentag mehr', place: 'Platz', earlier: 'Früher', later: 'Später',
    },
});
