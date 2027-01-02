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
        lost_one: '{{count}} point did not count: smoking, alcohol or too little water.',
        lost_other: '{{count}} points did not count: smoking, alcohol or too little water.',
        smoking: '{{count}} points did not count because of smoking.',
        alcohol: '{{count}} points did not count because of alcohol.',
        water: '{{count}} points wait for more water: 1.5 litres are the foundation.',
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
        lost_one: '{{count}} Punkt zählte nicht: Rauchen, Alkohol oder zu wenig Wasser.',
        lost_other: '{{count}} Punkte zählten nicht: Rauchen, Alkohol oder zu wenig Wasser.',
        smoking: '{{count}} Punkte zählten wegen Rauchen nicht.',
        alcohol: '{{count}} Punkte zählten wegen Alkohol nicht.',
        water: '{{count}} Punkte warten auf mehr Wasser: 1,5 Liter sind das Fundament.',
    },
});
