import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the profile and goals page. */
export default defineTranslations('GoalSettings', {
    en: {
        editProfile: 'Edit',
        calorieGoalAdjustments: 'Adjustment per phase',
        maintenanceDescription: 'Maintenance stays fixed at {{percent}} % of the total energy demand.',
        rangeLimiter: 'Range limiter',
        rangeLimiterDescription: 'Up to here the planner marks a day as on target.',
        bulk: 'Bulk',
        cut: 'Cut',
        rangeLess: 'Ten kcal less deviation for {{phase}}',
        rangeMore: 'Ten kcal more deviation for {{phase}}',
    },
    de: {
        editProfile: 'Bearbeiten',
        calorieGoalAdjustments: 'Anpassung je Phase',
        maintenanceDescription: 'Erhaltung bleibt fest bei {{percent}} % des Gesamtenergiebedarfs.',
        rangeLimiter: 'Bereichsbegrenzer',
        rangeLimiterDescription: 'Bis hier färbt der Planer einen Tag als „im Ziel“.',
        bulk: 'Aufbau',
        cut: 'Diät',
        rangeLess: 'Zehn kcal weniger Abweichung für {{phase}}',
        rangeMore: 'Zehn kcal mehr Abweichung für {{phase}}',
    },
});
