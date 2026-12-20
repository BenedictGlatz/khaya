import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the dish picture in the dish sheet. */
export default defineTranslations('DishPictureField', {
    en: {
        hint: 'Claude can draw a picture for this dish through the Fit Fuel connector.',
        picture: 'Picture of the dish, tap to remove it',
        removeTitle: 'Remove picture?',
        removeMessage: 'The dish shows its placeholder again. Claude can draw a new picture at any time.',
        remove: 'Remove',
    },
    de: {
        hint: 'Ein Bild zeichnet dir Claude über den Fit-Fuel-Connector.',
        picture: 'Bild des Gerichts, tippen zum Entfernen',
        removeTitle: 'Bild entfernen?',
        removeMessage: 'Das Gericht zeigt dann wieder seinen Platzhalter. Claude kann jederzeit ein neues Bild zeichnen.',
        remove: 'Entfernen',
    },
});
