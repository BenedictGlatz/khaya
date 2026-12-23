import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the refeed days' settings. */
export default defineTranslations('RefeedSection', {
    en: {
        title: 'Refeed days in a cut',
        on: 'Earn refeed days',
        description: 'Every {{cutDays}} days of cut earn {{earned}} days at maintenance. Take them as a weekend, or save up to {{max}} for a whole week. They help you keep going and cost about a day of progress each. You take them on Start, on the phase card.',
        advice: 'To get what the studies found, best save up a whole week and take it in one go.',
    },
    de: {
        title: 'Refeed-Tage in der Diät',
        on: 'Refeed-Tage sammeln',
        description: 'Je {{cutDays}} Diät-Tage bringen {{earned}} Tage auf Erhaltung. Nimm sie als Wochenende oder spare bis zu {{max}} für eine ganze Woche an. Sie helfen beim Durchhalten und kosten je etwa einen Tag Fortschritt. Du nimmst sie auf Start, auf der Phasen-Karte.',
        advice: 'Um die Ergebnisse der Studien zu erhalten, spare am besten eine ganze Woche an und nimm sie am Stück.',
    },
});
