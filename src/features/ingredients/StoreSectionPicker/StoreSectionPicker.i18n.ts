import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the store-section list in the ingredient form. */
export default defineTranslations('StoreSectionPicker', {
    en: {
        title: 'Store Section',
        hint: 'Pick a section and give it a name — names are shared across all ingredients. Hold ≡ and drag to change the order in the store',
        moveSection: 'Move section',
        none: 'None',
        addSection: 'Add Section',
        deleteSection: 'Delete Section',
        deleteSectionMessage: 'Are you sure you want to delete "{{name}}"?\n\nAll ingredients assigned to this section will be unassigned.',
        sectionPlaceholder: 'Section {{num}}',
    },
    de: {
        title: 'Abteilung im Laden',
        hint: 'Wähle eine Abteilung und gib ihr einen Namen — Namen werden für alle Zutaten geteilt. Halte ≡ und ziehe, um die Reihenfolge im Laden zu ändern',
        moveSection: 'Abteilung verschieben',
        none: 'Keine',
        addSection: 'Abteilung hinzufügen',
        deleteSection: 'Abteilung löschen',
        deleteSectionMessage: 'Bist du sicher, dass du "{{name}}" löschen möchtest?\n\nAlle Zutaten in dieser Abteilung werden nicht mehr zugeordnet.',
        sectionPlaceholder: 'Abteilung {{num}}',
    },
});
