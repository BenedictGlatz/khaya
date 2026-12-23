import { defineTranslations } from '@i18n/defineTranslations';

/** What a form that saves itself says about it. */
export default defineTranslations('AutoSaveNote', {
    en: { saves: 'Changes are saved automatically', notSaved: 'Not saved yet: {{problem}}' },
    de: { saves: 'Änderungen werden automatisch gespeichert', notSaved: 'Noch nicht gespeichert: {{problem}}' },
});
