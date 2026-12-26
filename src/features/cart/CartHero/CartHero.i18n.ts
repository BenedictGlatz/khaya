import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the accent card heading the shopping list. */
export default defineTranslations('CartHero', {
    en: {
        title: 'Shopping', back: 'Back to the pantry',
        forDates: 'For {{range}}',
        items_one: 'for {{count}} item',
        items_other: 'for {{count}} items',
        inCart: '{{checked}} of {{total}} in the cart',
        share: 'Share shopping list',
    },
    de: {
        title: 'Einkauf', back: 'Zurück zum Vorrat',
        forDates: 'Für {{range}}',
        items_one: 'für {{count}} Artikel',
        items_other: 'für {{count}} Artikel',
        inCart: '{{checked}} von {{total}} im Wagen',
        share: 'Einkaufsliste teilen',
    },
});
