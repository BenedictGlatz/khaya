import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the data and backup page. */
export default defineTranslations('DataSettings', {
    en: {
        backup: 'Backup',
        exportData: 'Export data',
        exportDescription: 'Saves everything as one backup file for Files, the cloud or mail',
        restoreData: 'Restore data',
        restoreDescription: 'Replaces everything on this device with a backup file',
        sampleData: 'Sample data',
        seedSampleData: 'Load sample data',
        seedDescription: 'Adds 20 sample ingredients and 5 dishes',
        seedPlans: 'Add training plans',
        seedPlansDescription: '4 example plans with their days and exercises',
    },
    de: {
        backup: 'Backup',
        exportData: 'Daten exportieren',
        exportDescription: 'Speichert alles als eine Backup-Datei für Dateien, Cloud oder Mail',
        restoreData: 'Daten wiederherstellen',
        restoreDescription: 'Ersetzt alles auf diesem Gerät durch eine Backup-Datei',
        sampleData: 'Beispieldaten',
        seedSampleData: 'Beispieldaten laden',
        seedDescription: '20 Beispielzutaten und 5 Gerichte hinzufügen',
        seedPlans: 'Trainingspläne hinzufügen',
        seedPlansDescription: '4 Beispielpläne mit Tagen und Übungen',
    },
});
