import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the refeed days on Start's phase card and their sheet. */
export default defineTranslations('RefeedRow', {
    en: {
        title: 'Refeed days',
        saved: '{{saved}} saved',
        today: 'Today',
        savedOf: '{{saved}} of {{max}} saved',
        nextIn: '{{earned}} more after {{days}} days of cut.',
        nextTomorrow: '{{earned}} more after today.',
        full: 'All saved up: more are lost until you take some.',
        singleDays: 'Single days',
        wholeWeek: 'Whole week',
        chooseDays: 'Tap a day to plan it, tap again to take it back. At most {{max}} within 7 days.',
        chooseWeek: 'Tap the first day of your week.',
        cost: 'On these days you eat at maintenance, the extra as carbs. Each one moves your goal back by about a day.',
        advice: 'To get what the studies found, best save up a whole week and take it in one go. The benefit of a refeed weekend rests on one small study only.',
    },
    de: {
        title: 'Refeed-Tage',
        saved: '{{saved}} gespart',
        today: 'Heute',
        savedOf: '{{saved}} von {{max}} gespart',
        nextIn: '{{earned}} weitere nach {{days}} Diät-Tagen.',
        nextTomorrow: '{{earned}} weitere nach dem heutigen Tag.',
        full: 'Alles angespart: Weitere verfallen, bis du welche nimmst.',
        singleDays: 'Einzelne Tage',
        wholeWeek: 'Ganze Woche',
        chooseDays: 'Tippe einen Tag an, um ihn einzuplanen, und nochmal, um ihn zurückzunehmen. Höchstens {{max}} in 7 Tagen.',
        chooseWeek: 'Tippe den ersten Tag deiner Woche an.',
        cost: 'An diesen Tagen isst du auf Erhaltung, das Mehr als Kohlenhydrate. Jeder verschiebt dein Ziel um etwa einen Tag.',
        advice: 'Um die Ergebnisse der Studien zu erhalten, spare am besten eine ganze Woche an und nimm sie am Stück. Der Nutzen eines Refeed-Wochenendes stützt sich nur auf eine kleine Studie.',
    },
});
