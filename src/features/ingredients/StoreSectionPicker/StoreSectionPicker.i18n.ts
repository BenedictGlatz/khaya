import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the store-section list in the ingredient form. */
export default defineTranslations('StoreSectionPicker', {
    en: {
        title: 'Store Section',
        hint: 'Tap a section to pick it, tap its name to rename it (names are shared across all ingredients). Hold a section and drag it to change the order in the store',
        renameSection: 'Rename section',
        moveSection: 'Move section',
        none: 'None',
        addSection: 'Add Section',
        deleteSection: 'Delete Section',
        deleteSectionMessage: 'Are you sure you want to delete "{{name}}"?\n\nAll ingredients assigned to this section will be unassigned.',
        sectionPlaceholder: 'Section {{num}}',
    },
    de: {
        title: 'Abteilung im Laden',
        hint: 'Tippe auf eine Abteilung, um sie zu wählen, und auf ihren Namen, um ihn zu ändern (Namen gelten für alle Zutaten). Halte eine Abteilung gedrückt und ziehe sie, um die Reihenfolge im Laden zu ändern',
        renameSection: 'Abteilung umbenennen',
        moveSection: 'Abteilung verschieben',
        none: 'Keine',
        addSection: 'Abteilung hinzufügen',
        deleteSection: 'Abteilung löschen',
        deleteSectionMessage: 'Bist du sicher, dass du "{{name}}" löschen möchtest?\n\nAlle Zutaten in dieser Abteilung werden nicht mehr zugeordnet.',
        sectionPlaceholder: 'Abteilung {{num}}',
    },
});
