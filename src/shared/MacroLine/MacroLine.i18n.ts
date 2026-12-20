import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the short macro line: a letter and the grams of each macro. */
export default defineTranslations('MacroLine', {
    en: {
        protein: 'P {{grams}}g',
        carbs: 'C {{grams}}g',
        fat: 'F {{grams}}g',
        spoken: '{{protein}} g protein, {{carbs}} g carbs, {{fat}} g fat',
    },
    de: {
        protein: 'P {{grams}}g',
        carbs: 'K {{grams}}g',
        fat: 'F {{grams}}g',
        spoken: '{{protein}} g Protein, {{carbs}} g Kohlenhydrate, {{fat}} g Fett',
    },
});
