import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the tree's page. */
export default defineTranslations('TreeScreen', {
    en: { todayPoints_one: 'Today {{count}} point', todayPoints_other: 'Today {{count}} points', errorLoad: 'Your tree could not be read. Tap to try again.', errorSave: 'That could not be saved. Please try again.' },
    de: { todayPoints_one: 'Heute {{count}} Punkt', todayPoints_other: 'Heute {{count}} Punkte', errorLoad: 'Dein Baum konnte nicht gelesen werden. Tippe, um es noch einmal zu versuchen.', errorSave: 'Das konnte nicht gespeichert werden. Bitte versuche es noch einmal.' },
});
