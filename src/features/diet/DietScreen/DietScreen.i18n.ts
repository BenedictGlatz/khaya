import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the meal planner screen. */
export default defineTranslations('DietScreen', {
    en: {
        mealPlanner: 'Meal Planner',
        presets: 'Presets',
        tickWeekTitle: 'Tick off the week',
        tickWeekMessage: 'All {{count}} meals of this week will be ticked off as eaten ({{open}} of them still open), and their ingredients taken from the stock.',
        tickWeekConfirm: 'Tick off',
        untickWeekTitle: 'Untick the week',
        untickWeekMessage: 'All {{count}} meals of this week will be marked as not eaten again, and their ingredients put back into the stock.',
        untickWeekConfirm: 'Untick',
        deleteCategory: 'Delete snack',
        deleteCategoryMessage: 'This snack and the meals in it are removed from this day only. The other days keep theirs.',
        breakfast: 'Breakfast',
        lunch: 'Lunch',
        dinner: 'Dinner',
        snack: 'Snack {{num}}',
        addSnack: 'Add snack',
    },
    de: {
        mealPlanner: 'Essensplaner',
        presets: 'Vorlagen',
        tickWeekTitle: 'Woche abhaken',
        tickWeekMessage: 'Alle {{count}} Mahlzeiten dieser Woche werden als gegessen abgehakt ({{open}} davon sind noch offen) und ihre Zutaten vom Vorrat abgezogen.',
        tickWeekConfirm: 'Abhaken',
        untickWeekTitle: 'Woche wieder öffnen',
        untickWeekMessage: 'Alle {{count}} Mahlzeiten dieser Woche werden wieder als nicht gegessen markiert und ihre Zutaten zurück in den Vorrat gelegt.',
        untickWeekConfirm: 'Wieder öffnen',
        deleteCategory: 'Snack löschen',
        deleteCategoryMessage: 'Dieser Snack und die Mahlzeiten darin werden nur von diesem Tag entfernt. Die anderen Tage behalten ihre.',
        breakfast: 'Frühstück',
        lunch: 'Mittagessen',
        dinner: 'Abendessen',
        snack: 'Snack {{num}}',
        addSnack: 'Snack hinzufügen',
    },
});
