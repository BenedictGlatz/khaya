import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the training plans' sheet. */
export default defineTranslations('SplitSheet', {
    en: {
        title: 'Training plans', name: 'Name', new: 'New plan',
        rename: 'Rename {{name}}', delete: 'Delete {{name}}',
        deleteTitle: 'Delete plan?', deleteMessage: '"{{name}}" is deleted with all its days.',
    },
    de: {
        title: 'Trainingspläne', name: 'Name', new: 'Neuer Plan',
        rename: '{{name}} umbenennen', delete: '{{name}} löschen',
        deleteTitle: 'Plan löschen?', deleteMessage: '„{{name}}“ wird mit allen Tagen gelöscht.',
    },
});
