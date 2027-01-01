import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the sheet that chooses a model of the AI chat. */
export default defineTranslations('AiModelSheet', {
    en: {
        chat: 'Chat and photos',
        images: 'Dish pictures',
        likeChat: 'Same as the chat',
        price: '${{input}} in, ${{output}} out',
        priceHint: 'Prices are for a million tokens, about 750,000 words. "In" is what you send, "out" is the answer.',
        none: 'None of the provider\'s models fits.',
    },
    de: {
        chat: 'Chat und Fotos',
        images: 'Gerichtebilder',
        likeChat: 'Wie im Chat',
        price: '{{input}} $ rein, {{output}} $ raus',
        priceHint: 'Preise für eine Million Tokens, etwa 750.000 Wörter. „Rein“ ist, was du schickst, „raus“ die Antwort.',
        none: 'Kein Modell des Anbieters passt.',
    },
});
