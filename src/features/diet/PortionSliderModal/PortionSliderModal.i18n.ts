import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the dialog that sets a planned meal's portions. */
export default defineTranslations('PortionSliderModal', {
    en: {
        title: 'Portions',
        slider: 'Portions, drag left for fewer, right for more',
        fewer: '0.1 portions fewer',
        more: '0.1 portions more',
        kcalProtein: '{{calories}} kcal • {{protein}}g Protein',
        remove: 'Remove from the plan',
        done: 'Done',
    },
    de: {
        title: 'Portionen',
        slider: 'Portionen, nach links ziehen für weniger, nach rechts für mehr',
        fewer: '0,1 Portionen weniger',
        more: '0,1 Portionen mehr',
        kcalProtein: '{{calories}} kcal • {{protein}}g Protein',
        remove: 'Aus dem Plan nehmen',
        done: 'Fertig',
    },
});
