import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the water card's own settings, under its row in the cards on Start. */
export default defineTranslations('WaterCardSettings', {
    en: {
        dailyGoal: 'Daily goal',
        litres: '{{litres}} l',
        less: 'A glass less',
        more: 'A glass more',
        recommended: 'Recommended for your weight',
        reset: 'Reset to the recommended {{litres}} l',
        activity: 'More when active',
        activityHint: '{{litres}} l more for each strenuous hour of the day, a rule of thumb',
        saunaDays: 'Sauna days',
        saunaHint: 'Mark a day on the card, for {{litres}} l more',
        everyWeek: 'Every week on',
        everyWeekHint: 'Ticked by itself on these days. You can untick it on the card.',
    },
    de: {
        dailyGoal: 'Tagesziel',
        litres: '{{litres}} l',
        less: 'Ein Glas weniger',
        more: 'Ein Glas mehr',
        recommended: 'Empfohlen für dein Gewicht',
        reset: 'Auf empfohlene {{litres}} l zurücksetzen',
        activity: 'Mehr bei Aktivität',
        activityHint: '{{litres}} l mehr je anstrengender Stunde am Tag, als Faustregel',
        saunaDays: 'Saunatage',
        saunaHint: 'Auf der Karte markieren, für {{litres}} l mehr',
        everyWeek: 'Jede Woche am',
        everyWeekHint: 'An diesen Tagen von selbst angehakt. Auf der Karte kannst du das Häkchen entfernen.',
    },
});
