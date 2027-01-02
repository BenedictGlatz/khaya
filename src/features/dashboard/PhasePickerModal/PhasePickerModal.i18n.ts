import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the sheet that chooses the goal phase and its dates. */
export default defineTranslations('PhasePickerModal', {
    en: {
        title: 'Goal phase',
        subtitle: 'Sets your daily target in the planner',
        bulk: 'Build muscle with a surplus',
        maintenance: 'Keep your weight',
        cut: 'Lose weight with a deficit',
        withCalories: '{{hint}} · {{calories}} kcal',
        period: 'Period',
        planMore: 'Plan more phases',
        start: 'Start',
        end: 'End',
        startSpoken: 'Start date {{date}}, change it',
        endSpoken: 'End date {{date}}, change it',
    },
    de: {
        title: 'Ziel-Phase',
        subtitle: 'Bestimmt dein Tagesziel im Planer',
        bulk: 'Mit Überschuss Muskeln aufbauen',
        maintenance: 'Gewicht halten',
        cut: 'Mit Defizit abnehmen',
        withCalories: '{{hint}} · {{calories}} kcal',
        period: 'Zeitraum',
        planMore: 'Weitere Phasen planen',
        start: 'Start',
        end: 'Ende',
        startSpoken: 'Startdatum {{date}}, ändern',
        endSpoken: 'Enddatum {{date}}, ändern',
    },
});
