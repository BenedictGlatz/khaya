import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of drawing a dish's picture from its editor. */
export default defineTranslations('DrawPicture', {
    en: {
        hint: 'Claude can draw a picture for this dish through the Khaya connector.',
        draw: 'Draw a picture', again: 'Draw a new picture', drawing: 'Drawing…',
        waits: 'Done. The new picture waits for you at the top of Dishes.',
        failed: 'That did not work. Try again, or choose another model in the settings.',
    },
    de: {
        hint: 'Ein Bild zeichnet dir Claude über den Khaya-Connector.',
        draw: 'Bild zeichnen', again: 'Neues Bild zeichnen', drawing: 'Zeichnet…',
        waits: 'Fertig. Das neue Bild wartet oben bei Gerichte auf dich.',
        failed: 'Das hat nicht geklappt. Versuch es noch einmal oder wähl in den Einstellungen ein anderes Modell.',
    },
});
