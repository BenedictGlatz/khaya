import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the calorie preview in the settings. */
export default defineTranslations('CaloriePreview', {
    en: {
        title: 'Calorie preview',
        activeLabel: '{{label}} · active',
        baseTdee: 'Base TDEE',
        baseTdeeDescription: 'Your total daily energy expenditure',
        bulkTarget: 'Bulk target',
        bulkTargetDescription: '+{{percent}} % surplus',
        maintenanceTarget: 'Maintenance target',
        maintenanceTargetDescription: '{{percent}} % of total energy demand',
        cutTarget: 'Cut target',
        cutTargetDescription: '{{percent}} % deficit',
    },
    de: {
        title: 'Kalorienvorschau',
        activeLabel: '{{label}} · aktiv',
        baseTdee: 'Grund-TDEE',
        baseTdeeDescription: 'Dein täglicher Gesamtenergieumsatz',
        bulkTarget: 'Aufbau-Ziel',
        bulkTargetDescription: '+{{percent}} % Überschuss',
        maintenanceTarget: 'Erhaltungs-Ziel',
        maintenanceTargetDescription: '{{percent}} % des Gesamtenergiebedarfs',
        cutTarget: 'Diät-Ziel',
        cutTargetDescription: '{{percent}} % Defizit',
    },
});
