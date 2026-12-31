import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the vitamins and minerals in the ingredient form. */
export default defineTranslations('MicronutrientFieldsCard', {
    en: {
        title: 'Vitamins and minerals (per 100g)',
        none: 'Nothing entered yet',
        filled: '{{filled}} of {{total}} entered',
        filledWithEstimates: '{{filled}} of {{total}} entered, {{estimates}} estimated',
        hint: 'Leave empty what you don\'t know. An empty field counts as unknown, not as 0.',
        estimated: '{{name}}, estimated',
    },
    de: {
        title: 'Vitamine und Mineralstoffe (pro 100g)',
        none: 'Noch nichts eingetragen',
        filled: '{{filled}} von {{total}} eingetragen',
        filledWithEstimates: '{{filled}} von {{total}} eingetragen, {{estimates}} geschätzt',
        hint: 'Was du nicht weißt, lass leer. Leer zählt als unbekannt, nicht als 0.',
        estimated: '{{name}}, geschätzt',
    },
});
