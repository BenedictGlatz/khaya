import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the summary above the shopping list. */
export default defineTranslations('CartSummary', {
    en: {
        itemsToBuy: 'Items to buy',
        alreadyInStock: 'Already in stock',
        count: '{{count}} selected',
        selectAll: 'Select All',
        deselectAll: 'Deselect All',
    },
    de: {
        itemsToBuy: 'Zu kaufende Artikel',
        alreadyInStock: 'Bereits auf Lager',
        count: '{{count}} ausgewählt',
        selectAll: 'Alle auswählen',
        deselectAll: 'Alle abwählen',
    },
});
