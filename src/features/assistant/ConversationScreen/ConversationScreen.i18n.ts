import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the page with the conversation. */
export default defineTranslations('ConversationScreen', {
    en: {
        title: 'Conversation',
        today: 'Today', yesterday: 'Yesterday', moment: '{{day}}, {{time}}',
        delete: 'Delete conversation', deleteTitle: 'Delete conversation?', deleteMessage: 'What I logged for you stays.',
        exampleLog: 'Two glasses of water', exampleAsk: 'What fits for dinner today?', exampleSleep: 'I slept from eleven to seven',
    },
    de: {
        title: 'Gespräch',
        today: 'Heute', yesterday: 'Gestern', moment: '{{day}}, {{time}}',
        delete: 'Gespräch löschen', deleteTitle: 'Gespräch löschen?', deleteMessage: 'Was ich für dich eingetragen habe, bleibt.',
        exampleLog: 'Zwei Gläser Wasser', exampleAsk: 'Was passt heute zum Abendessen?', exampleSleep: 'Ich habe von elf bis sieben geschlafen',
    },
});
