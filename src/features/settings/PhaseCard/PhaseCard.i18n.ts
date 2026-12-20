import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the bulk and cut tiles in the settings. */
export default defineTranslations('PhaseCard', {
    en: {
        bulk: 'Bulk',
        cut: 'Cut',
        completeProfile: 'Complete your profile to see calorie amounts',
        calorieCalc: '= {{calories}} kcal total ({{tdee}} TDEE + {{surplus}} kcal)',
        calorieCalcDeficit: '= {{calories}} kcal total ({{tdee}} TDEE {{deficit}} kcal)',
        less: 'One percent less for {{phase}}',
        more: 'One percent more for {{phase}}',
    },
    de: {
        bulk: 'Aufbau',
        cut: 'Diät',
        completeProfile: 'Vervollständige dein Profil, um Kalorienmengen zu sehen',
        calorieCalc: '= {{calories}} kcal gesamt ({{tdee}} TDEE + {{surplus}} kcal)',
        calorieCalcDeficit: '= {{calories}} kcal gesamt ({{tdee}} TDEE {{deficit}} kcal)',
        less: 'Ein Prozent weniger für {{phase}}',
        more: 'Ein Prozent mehr für {{phase}}',
    },
});
