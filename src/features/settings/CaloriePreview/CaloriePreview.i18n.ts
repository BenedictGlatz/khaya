import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the calorie preview in the settings. */
export default defineTranslations('CaloriePreview', {
    en: {
        title: 'CALORIE PREVIEW',
        baseTdee: 'Base TDEE',
        baseTdeeDescription: 'Your total daily energy expenditure',
        bulkTarget: 'Bulk Target',
        bulkTargetDescription: '+{{percent}}% surplus',
        maintenanceTarget: 'Maintenance Target',
        maintenanceTargetDescription: '{{percent}}% of total energy demand',
        cutTarget: 'Cut Target',
        cutTargetDescription: '{{percent}}% deficit',
    },
    de: {
        title: 'KALORIENVORSCHAU',
        baseTdee: 'Grund-TDEE',
        baseTdeeDescription: 'Dein täglicher Gesamtenergieumsatz',
        bulkTarget: 'Aufbau-Ziel',
        bulkTargetDescription: '+{{percent}}% Überschuss',
        maintenanceTarget: 'Erhaltungs-Ziel',
        maintenanceTargetDescription: '{{percent}}% des Gesamtenergiebedarfs',
        cutTarget: 'Diät-Ziel',
        cutTargetDescription: '{{percent}}% Defizit',
    },
});
