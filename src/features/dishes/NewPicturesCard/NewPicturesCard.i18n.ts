import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the card with the new dish pictures that wait for an answer. */
export default defineTranslations('NewPicturesCard', {
    en: {
        title: 'New pictures from Claude',
        hint: 'The old picture stays until you take the new one.',
        take: 'Take the new picture of {{name}}',
        discard: 'Discard the new picture of {{name}}',
        takeAll: 'Take all',
    },
    de: {
        title: 'Neue Bilder von Claude',
        hint: 'Das alte Bild bleibt, bis du das neue übernimmst.',
        take: 'Neues Bild von {{name}} übernehmen',
        discard: 'Neues Bild von {{name}} verwerfen',
        takeAll: 'Alle übernehmen',
    },
});
