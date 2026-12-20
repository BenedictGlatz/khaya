import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the weight page with every weigh-in. */
export default defineTranslations('WeightLogScreen', {
    en: {
        title: 'Weigh-ins',
        subtitle_one: '{{count}} entry · latest {{weight}} kg',
        subtitle_other: '{{count}} entries · latest {{weight}} kg',
        add: 'Log weight',
        footnote: 'Weigh-ins with a heart come from Apple Health through your Shortcut. You can change or delete them here just the same.',
        emptyTitle: 'No weigh-ins yet',
        empty: 'Log your weight, and it appears here with every one after it.',
        pickDate: 'Date of the weigh-in',
        deleteTitle: 'Delete weigh-in?',
        deleteMessage: 'The weigh-in of {{date}} ({{weight}} kg) will be deleted.',
    },
    de: {
        title: 'Wiegungen',
        subtitle_one: '{{count}} Eintrag · zuletzt {{weight}} kg',
        subtitle_other: '{{count}} Einträge · zuletzt {{weight}} kg',
        add: 'Gewicht eintragen',
        footnote: 'Werte mit Herz kommen aus Apple Health über deinen Kurzbefehl. Du kannst sie hier genauso ändern oder löschen.',
        emptyTitle: 'Noch keine Wiegungen',
        empty: 'Trag dein Gewicht ein, dann steht es hier mit jeder weiteren Wiegung.',
        pickDate: 'Datum der Wiegung',
        deleteTitle: 'Wiegung löschen?',
        deleteMessage: 'Die Wiegung vom {{date}} ({{weight}} kg) wird gelöscht.',
    },
});
