import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the dish picture in the dish sheet. */
export default defineTranslations('DishPictureField', {
    en: {
        picture: 'Picture of the dish, tap to remove it',
        removeTitle: 'Remove picture?',
        removeMessage: 'The dish shows its placeholder again. A new picture can be drawn at any time.',
        remove: 'Remove',
    },
    de: {
        picture: 'Bild des Gerichts, tippen zum Entfernen',
        removeTitle: 'Bild entfernen?',
        removeMessage: 'Das Gericht zeigt dann wieder seinen Platzhalter. Ein neues Bild kannst du jederzeit zeichnen lassen.',
        remove: 'Entfernen',
    },
});
