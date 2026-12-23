import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the training plans' sheet, with the names of the templates and their days. */
export default defineTranslations('SplitSheet', {
    en: {
        title: 'Training plans', name: 'Name', new: 'New plan', newName: 'My plan',
        empty: 'Empty plan', emptyHint: 'Put the days together yourself',
        rename: 'Rename {{name}}', delete: 'Delete {{name}}',
        deleteTitle: 'Delete plan?', deleteMessage: '"{{name}}" is deleted with all its days.',
        hybrid4: 'Hybrid 4', hybrid5: 'Hybrid 5', arnold5: 'Arnold split', pushPull4: 'Push/pull + antagonists',
        shouldersArms: 'Shoulders & arms', shouldersArmsAbs: 'Shoulders, arms & abs', chestBack: 'Chest & back', upperBody: 'Upper body',
        legs: 'Legs', pushQuads: 'Push & quads', pullHamstrings: 'Pull & hamstrings',
    },
    de: {
        title: 'Trainingspläne', name: 'Name', new: 'Neuer Plan', newName: 'Mein Plan',
        empty: 'Leerer Plan', emptyHint: 'Stell die Tage selbst zusammen',
        rename: '{{name}} umbenennen', delete: '{{name}} löschen',
        deleteTitle: 'Plan löschen?', deleteMessage: '„{{name}}“ wird mit allen Tagen gelöscht.',
        hybrid4: 'Hybrid 4', hybrid5: 'Hybrid 5', arnold5: 'Arnold-Split', pushPull4: 'Push/Pull + Antagonisten',
        shouldersArms: 'Schultern & Arme', shouldersArmsAbs: 'Schultern, Arme & Bauch', chestBack: 'Brust & Rücken', upperBody: 'Oberkörper',
        legs: 'Beine', pushQuads: 'Push & Quadrizeps', pullHamstrings: 'Pull & Beinbeuger',
    },
});
