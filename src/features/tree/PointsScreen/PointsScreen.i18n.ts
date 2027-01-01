import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the page with the points of the days, and of its two cards. */
export default defineTranslations('PointsScreen', {
    en: {
        title: 'Points',
        month: '{{month}} {{year}}',
        previousMonth: 'Previous month',
        nextMonth: 'Next month',
        inMonth: '{{points}}, that is {{metres}} m',
        points_one: '{{count}} point',
        points_other: '{{count}} points',
        dayLabel: '{{weekday}}, {{month}} {{day}}',
        dayPoints: '{{day}}: {{points}}',
        today: 'Today',
        ofMost: 'of {{most}} points',
        noParts: 'Where the points came from is not kept for this day.',
        water_one: 'Water with {{count}} point',
        water_other: 'Water with {{count}} points',
        openTree: 'Look at the tree',
    },
    de: {
        title: 'Punkte',
        month: '{{month}} {{year}}',
        previousMonth: 'Vorheriger Monat',
        nextMonth: 'Nächster Monat',
        inMonth: '{{points}}, das sind {{metres}} m',
        points_one: '{{count}} Punkt',
        points_other: '{{count}} Punkte',
        dayLabel: '{{weekday}}, {{day}}. {{month}}',
        dayPoints: '{{day}}: {{points}}',
        today: 'Heute',
        ofMost: 'von {{most}} Punkten',
        noParts: 'Woher die Punkte kamen, ist für diesen Tag nicht gespeichert.',
        water_one: 'Mit {{count}} Punkt gießen',
        water_other: 'Mit {{count}} Punkten gießen',
        openTree: 'Baum ansehen',
    },
});
