import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of one shopping-list row. */
export default defineTranslations('CartItemRow', {
    en: {
        packages: '{{count}} × {{grams}} g',
        need: 'need {{grams}} g',
        noPrice: '–',
        toCart: 'Put {{name}} in the cart',
        inCart: '{{name}} is in the cart',
    },
    de: {
        packages: '{{count}} × {{grams}} g',
        need: 'brauche {{grams}} g',
        noPrice: '–',
        toCart: '{{name}} in den Wagen',
        inCart: '{{name}} ist im Wagen',
    },
});
