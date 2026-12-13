import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the bulk and cut cards in the settings. */
export default defineTranslations('PhaseCard', {
    en: {
        bulkPercent: 'Bulk (%)',
        cutPercent: 'Cut (%)',
        appliedToTotalEnergy: 'Applied to total energy demand',
        completeProfile: 'Complete your profile to see calorie amounts',
        calorieCalc: '= {{calories}} kcal total ({{tdee}} TDEE + {{surplus}} kcal)',
        calorieCalcDeficit: '= {{calories}} kcal total ({{tdee}} TDEE {{deficit}} kcal)',
        rangeLimiter: 'Range Limiter (kcal)',
        rangeLimiterDescription: 'Allowed deviation before alerts',
    },
    de: {
        bulkPercent: 'Aufbau (%)',
        cutPercent: 'Diät (%)',
        appliedToTotalEnergy: 'Angewandt auf den Gesamtenergiebedarf',
        completeProfile: 'Vervollständige dein Profil, um Kalorienmengen zu sehen',
        calorieCalc: '= {{calories}} kcal gesamt ({{tdee}} TDEE + {{surplus}} kcal)',
        calorieCalcDeficit: '= {{calories}} kcal gesamt ({{tdee}} TDEE {{deficit}} kcal)',
        rangeLimiter: 'Bereichsbegrenzer (kcal)',
        rangeLimiterDescription: 'Erlaubte Abweichung vor Warnungen',
    },
});
