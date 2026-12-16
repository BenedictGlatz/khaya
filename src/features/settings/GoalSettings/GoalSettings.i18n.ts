import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the profile and goals page. */
export default defineTranslations('GoalSettings', {
    en: {
        profile: 'PROFILE',
        editProfile: 'Edit Profile',
        calorieGoalAdjustments: 'CALORIE GOAL ADJUSTMENTS',
        maintenance: 'Maintenance',
        maintenanceDescription: 'Fixed at {{percent}}% of total energy demand',
    },
    de: {
        profile: 'PROFIL',
        editProfile: 'Profil bearbeiten',
        calorieGoalAdjustments: 'KALORIENZIEL-ANPASSUNGEN',
        maintenance: 'Erhaltung',
        maintenanceDescription: 'Fest bei {{percent}}% des Gesamtenergiebedarfs',
    },
});
