import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the summary above the shopping list. */
export default defineTranslations('CartSummary', {
    en: {
        itemsToBuy: 'Items to buy',
        alreadyInStock: 'Already in stock',
        selectAll: 'Select all',
        deselectAll: 'Deselect all',
    },
    de: {
        itemsToBuy: 'Zu kaufende Artikel',
        alreadyInStock: 'Bereits auf Lager',
        selectAll: 'Alle auswählen',
        deselectAll: 'Alle abwählen',
    },
});
