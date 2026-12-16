import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the data and backup page. */
export default defineTranslations('DataSettings', {
    en: {
        backup: 'BACKUP',
        exportData: 'Export Data',
        exportDescription: 'Saves everything as one backup file you can keep in Files, in the cloud or send to yourself',
        restoreData: 'Restore Data',
        restoreDescription: 'Replaces everything on this device with the data of a backup file',
        sampleData: 'SAMPLE DATA',
        seedSampleData: '🌱 Seed Sample Data',
        seedDescription: 'Add 20 sample ingredients and 5 dishes',
    },
    de: {
        backup: 'BACKUP',
        exportData: 'Daten exportieren',
        exportDescription: 'Speichert alles als eine Backup-Datei, die du in Dateien, in der Cloud oder per Mail an dich selbst ablegen kannst',
        restoreData: 'Daten wiederherstellen',
        restoreDescription: 'Ersetzt alles auf diesem Gerät durch die Daten einer Backup-Datei',
        sampleData: 'BEISPIELDATEN',
        seedSampleData: '🌱 Beispieldaten laden',
        seedDescription: '20 Beispielzutaten und 5 Gerichte hinzufügen',
    },
});
