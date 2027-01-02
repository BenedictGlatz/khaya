import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the question how much was drunk. */
export default defineTranslations('WaterAmountSheet', {
    en: { title: 'How much was it?', unit: 'l', goal: 'Your goal: {{litres}} l. Coffee and tea count too.', less: 'A glass less', more: 'A glass more', done: 'Done' },
    de: { title: 'Wie viel war es?', unit: 'l', goal: 'Dein Ziel: {{litres}} l. Kaffee und Tee zählen mit.', less: 'Ein Glas weniger', more: 'Ein Glas mehr', done: 'Fertig' },
});
