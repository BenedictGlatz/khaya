import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the water card's own settings, under its row in the cards on Start. */
export default defineTranslations('WaterCardSettings', {
    en: {
        track: 'Track',
        show: 'Only show',
        trackHint: 'Tap the drop for a glass, hold it to fill up',
        showHint: 'Start only says how much to drink today',
        dailyGoal: 'Daily goal',
        litres: '{{litres}} l',
        less: 'A glass less',
        more: 'A glass more',
        recommended: 'Recommended for your weight',
        reset: 'Reset to the recommended {{litres}} l',
        activity: 'More when active',
        activityHint: 'The goal rises with the strenuous hours of the day',
        perHour: 'Extra per hour',
        perHourHint: 'Your own amount: weigh yourself before and after an hour of training. 1\u00a0kg less is about 1\u00a0l, plus what you drank.',
    },
    de: {
        track: 'Mitzählen',
        show: 'Nur anzeigen',
        trackHint: 'Tropfen antippen für ein Glas, halten füllt auf',
        showHint: 'Auf Start steht nur, wie viel du heute trinken solltest',
        dailyGoal: 'Tagesziel',
        litres: '{{litres}} l',
        less: 'Ein Glas weniger',
        more: 'Ein Glas mehr',
        recommended: 'Empfohlen für dein Gewicht',
        reset: 'Auf empfohlene {{litres}} l zurücksetzen',
        activity: 'Mehr bei Aktivität',
        activityHint: 'Das Ziel steigt mit den anstrengenden Stunden am Tag',
        perHour: 'Extra pro Stunde',
        perHourHint: 'Dein Wert: Wieg dich vor und nach einer Stunde Training. 1\u00a0kg weniger ist etwa 1\u00a0l, plus was du getrunken hast.',
    },
});
