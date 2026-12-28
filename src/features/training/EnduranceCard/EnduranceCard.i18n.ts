import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the line with the week's endurance. */
export default defineTranslations('EnduranceCard', {
    en: { title: 'Endurance', missing: '{{minutes}} left to the weekly recommendation', reached: 'Weekly recommendation reached' },
    de: { title: 'Ausdauer', missing: 'Noch {{minutes}} bis zur Empfehlung pro Woche', reached: 'Empfehlung pro Woche erreicht' },
});
