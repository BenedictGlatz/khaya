import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the shopping cart screen itself; its list parts have their own. */
export default defineTranslations('CartScreen', {
    en: {
        title: 'Shopping Cart',
        nothingToBuy: 'Nothing to buy!',
        nothingToBuySubtitle: 'Plan meals for the upcoming week and ingredients will appear here.',
        selected: '{{count}} selected',
        total: 'Total: €{{amount}}',
        confirmPurchase: 'Confirm Purchase',
        confirmPurchaseTitle: 'Confirm Purchase',
        confirmPurchaseMessage: 'Mark {{count}} item(s) as bought?\n\nThis will add the purchased quantities to your ingredient stock.',
        stockUpdateError: 'Failed to update stock. Please try again.',
        share: 'Share shopping list',
        copiedTitle: 'Copied',
        copiedMessage: 'The shopping list is on the clipboard, ready to paste.',
        shareError: 'The shopping list could not be shared.',
        moveError: 'The section could not be moved.',
    },
    de: {
        title: 'Einkaufsliste',
        nothingToBuy: 'Nichts zu kaufen!',
        nothingToBuySubtitle: 'Plane Mahlzeiten für die kommende Woche und die Zutaten erscheinen hier.',
        selected: '{{count}} ausgewählt',
        total: 'Gesamt: €{{amount}}',
        confirmPurchase: 'Einkauf bestätigen',
        confirmPurchaseTitle: 'Einkauf bestätigen',
        confirmPurchaseMessage: '{{count}} Artikel als gekauft markieren?\n\nDie gekauften Mengen werden deinem Zutatenbestand hinzugefügt.',
        stockUpdateError: 'Bestand konnte nicht aktualisiert werden. Bitte versuche es erneut.',
        share: 'Einkaufsliste teilen',
        copiedTitle: 'Kopiert',
        copiedMessage: 'Die Einkaufsliste ist in der Zwischenablage und kann eingefügt werden.',
        shareError: 'Die Einkaufsliste konnte nicht geteilt werden.',
        moveError: 'Die Abteilung konnte nicht verschoben werden.',
    },
});
