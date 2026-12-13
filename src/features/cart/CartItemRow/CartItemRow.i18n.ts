import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of one shopping-list row. */
export default defineTranslations('CartItemRow', {
    en: {
        need: 'Need: {{grams}}g',
        inStock: 'in stock: {{grams}}g',
        inStockLabel: 'In Stock ✓',
    },
    de: {
        need: 'Benötigt: {{grams}}g',
        inStock: 'vorrätig: {{grams}}g',
        inStockLabel: 'Auf Lager ✓',
    },
});
