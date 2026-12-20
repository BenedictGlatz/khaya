import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the store-section list in the ingredient form. */
export default defineTranslations('StoreSectionPicker', {
    en: {
        hint: 'Tap to choose, the pencil to rename (names are shared by all ingredients). Hold and drag to change the order in the store.',
        renameSection: 'Rename section',
        moveSection: 'Move section',
        none: 'None',
        addSection: 'Add Section',
        deleteSection: 'Delete Section',
        deleteSectionMessage: 'Are you sure you want to delete "{{name}}"?\n\nAll ingredients assigned to this section will be unassigned.',
        sectionPlaceholder: 'Section {{num}}',
    },
    de: {
        hint: 'Tippe zum Wählen, auf den Stift zum Umbenennen (Namen gelten für alle Zutaten). Gedrückt halten und ziehen ändert die Reihenfolge im Laden.',
        renameSection: 'Abteilung umbenennen',
        moveSection: 'Abteilung verschieben',
        none: 'Keine',
        addSection: 'Abteilung hinzufügen',
        deleteSection: 'Abteilung löschen',
        deleteSectionMessage: 'Bist du sicher, dass du "{{name}}" löschen möchtest?\n\nAlle Zutaten in dieser Abteilung werden nicht mehr zugeordnet.',
        sectionPlaceholder: 'Abteilung {{num}}',
    },
});
