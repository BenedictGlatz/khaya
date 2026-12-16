import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Settings → Claude: the notes Claude follows when it plans. */
export default defineTranslations('ClaudeNotes', {
    en: {
        title: 'NOTES FOR CLAUDE',
        description: 'Claude reads these whenever it plans for you through the Fit Fuel connector, like an extra instruction. Write how you like to eat, in your own words. Claude also learns from your planner in which meal you usually have each dish.',
        placeholder: 'e.g. Mornings mostly muesli or a skyr bowl. Lunch bread, preferably protein bread. Dinner warm. Quick on weekdays (under 20 min), more effort at the weekend is fine.',
        saved: 'Saved',
        saving: 'Saving …',
        saveFailed: 'Could not be saved. Please try again.',
        characters: '{{count}} / {{max}}',
    },
    de: {
        title: 'HINWEISE FÜR CLAUDE',
        description: 'Claude liest das jedes Mal, wenn es über den Fit-Fuel-Connector für dich plant, wie eine zusätzliche Anweisung. Schreib in deinen Worten, wie du gern isst. Außerdem lernt Claude aus deinem Planer, zu welcher Mahlzeit du welches Gericht meist isst.',
        placeholder: 'z. B. Morgens meist Müsli oder Skyr-Bowl. Mittags Brot, gern Eiweißbrot. Abends warm. Unter der Woche schnell (unter 20 min), am Wochenende darf es aufwendiger sein.',
        saved: 'Gespeichert',
        saving: 'Wird gespeichert …',
        saveFailed: 'Konnte nicht gespeichert werden. Bitte versuche es noch einmal.',
        characters: '{{count}} / {{max}}',
    },
});
