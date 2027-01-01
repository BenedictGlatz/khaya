import { defineTranslations } from '@i18n/defineTranslations';

/** Where points come from, on Start's tree card and on the points page. */
export default defineTranslations('PointParts', {
    en: {
        training: 'Training',
        steps: 'Steps',
        heart: 'Heart',
        food: 'Meals',
        sleep: 'Sleep',
        contacts: 'Contacts',
        ofMax: '{{points}} of {{max}}',
        mostOpen_one: 'Most is open for {{part}}: {{count}} point',
        mostOpen_other: 'Most is open for {{part}}: {{count}} points',
        allReached: 'Nothing left open',
        lost_one: '{{count}} point did not count: smoking, alcohol or a day without an entry.',
        lost_other: '{{count}} points did not count: smoking, alcohol or a day without an entry.',
    },
    de: {
        training: 'Training',
        steps: 'Schritte',
        heart: 'Herz',
        food: 'Essen',
        sleep: 'Schlaf',
        contacts: 'Kontakte',
        ofMax: '{{points}} von {{max}}',
        mostOpen_one: 'Am meisten offen: {{part}}, {{count}} Punkt',
        mostOpen_other: 'Am meisten offen: {{part}}, {{count}} Punkte',
        allReached: 'Alles geschafft',
        lost_one: '{{count}} Punkt zählte nicht: Rauchen, Alkohol oder ein Tag ohne Eintrag.',
        lost_other: '{{count}} Punkte zählten nicht: Rauchen, Alkohol oder ein Tag ohne Eintrag.',
    },
});
