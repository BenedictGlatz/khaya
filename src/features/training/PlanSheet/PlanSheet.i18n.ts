import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the training plan's sheet with its four steps. */
export default defineTranslations('PlanSheet', {
    en: {
        steps: 'Steps', step_plan: 'Plan', step_flow: 'Schedule', step_day: 'Training', step_exercises: 'Exercises',
        title: 'Training plan', newPlan: 'New plan', newPlanName: 'My plan', newDayName: 'Training {{number}}',
        days_one: '{{count}} training day', days_other: '{{count}} training days',
        moreAbout: 'More about {{name}}', copy: 'Copy', rename: 'Rename', name: 'Name', copyName: '{{name}} (copy)',
        deletePlanTitle: 'Delete plan?', deletePlanMessage: '"{{name}}" is deleted with all its days.',
        deleteDayTitle: 'Delete training?', deleteDayMessage: '"{{name}}" is deleted with its exercises.',
        weekdays: 'Weekdays', rhythm: 'Rhythm', rest: 'Rest', today: 'Today', next: 'and {{count}} more',
        newTraining: 'New training', chosen: '{{count}} of {{max}}', dayNumber: 'Day {{number}}',
        limitHint: 'A day can hold up to {{max}} trainings. They appear in the tree in this order.',
        addToDay: 'Add a training to day {{number}}', makeToday: 'Makes it today',
        moveUp: 'Move up', moveDown: 'Move down', move: 'Move {{name}}', lessRest: 'One rest day less', moreRest: 'One rest day more',
        noDays: 'No training yet.', noExercises: 'No exercises yet.', addExercises: 'Add exercises', unknown: 'Deleted exercise',
        chooseDay: 'Choose another training, {{name}} is shown', start: 'Start', continue: 'Continue workout',
        newExercise: 'New exercise', finished: 'Done', done_one: 'Done · {{count}} exercise', done_other: 'Done · {{count}} exercises',
    },
    de: {
        steps: 'Schritte', step_plan: 'Plan', step_flow: 'Ablauf', step_day: 'Tag', step_exercises: 'Übungen',
        title: 'Trainingsplan', newPlan: 'Neuer Plan', newPlanName: 'Mein Plan', newDayName: 'Training {{number}}',
        days_one: '{{count}} Trainingstag', days_other: '{{count}} Trainingstage',
        moreAbout: 'Mehr zu {{name}}', copy: 'Kopieren', rename: 'Umbenennen', name: 'Name', copyName: '{{name}} (Kopie)',
        deletePlanTitle: 'Plan löschen?', deletePlanMessage: '„{{name}}“ wird mit allen Tagen gelöscht.',
        deleteDayTitle: 'Training löschen?', deleteDayMessage: '„{{name}}“ wird mit seinen Übungen gelöscht.',
        weekdays: 'Wochentage', rhythm: 'Rhythmus', rest: 'Pause', today: 'Heute', next: 'und {{count}} weitere',
        newTraining: 'Neues Training', chosen: '{{count}} von {{max}}', dayNumber: 'Tag {{number}}',
        limitHint: 'Pro Tag sind bis zu {{max}} Einheiten möglich. Sie erscheinen im Baum in dieser Reihenfolge.',
        addToDay: 'Einheit an Tag {{number}} hinzufügen', makeToday: 'Setzt es auf heute',
        moveUp: 'Nach oben', moveDown: 'Nach unten', move: '{{name}} verschieben', lessRest: 'Ein Pausentag weniger', moreRest: 'Ein Pausentag mehr',
        noDays: 'Noch kein Training.', noExercises: 'Noch keine Übungen.', addExercises: 'Übungen hinzufügen', unknown: 'Gelöschte Übung',
        chooseDay: 'Anderes Training wählen, gezeigt wird {{name}}', start: 'Starten', continue: 'Training fortsetzen',
        newExercise: 'Neue Übung', finished: 'Fertig', done_one: 'Fertig · {{count}} Übung', done_other: 'Fertig · {{count}} Übungen',
    },
});
