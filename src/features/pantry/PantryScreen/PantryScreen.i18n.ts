import { defineTranslations } from '@i18n/defineTranslations';

/** The button that leads from the pantry to the shopping list. */
export default defineTranslations('PantryScreen', {
    en: { shopping: 'Shopping', items_one: '{{count}} item', items_other: '{{count}} items' },
    de: { shopping: 'Einkauf', items_one: '{{count}} Artikel', items_other: '{{count}} Artikel' },
});
