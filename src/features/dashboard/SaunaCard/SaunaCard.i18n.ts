import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Start's sauna card and its sheet. */
export default defineTranslations('SaunaCard', {
    en: {
        title: 'Sauna',
        sheetTitle: 'Sauna today',
        settings: 'Settings',
        today: 'In the sauna today',
        minutes: 'Time',
        temperature: 'Temperature',
        less: 'Less: {{what}}',
        more: 'More: {{what}}',
        drink: 'Drink {{litres}} l more',
    },
    de: {
        title: 'Sauna',
        sheetTitle: 'Sauna heute',
        settings: 'Einstellungen',
        today: 'Heute in der Sauna',
        minutes: 'Dauer',
        temperature: 'Temperatur',
        less: 'Weniger: {{what}}',
        more: 'Mehr: {{what}}',
        drink: '{{litres}} l mehr trinken',
    },
});
