import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of drawing all the missing dish pictures. */
export default defineTranslations('DishPictureRun', {
    en: {
        title: 'Dish pictures',
        missing_one: '{{count}} dish has no picture', missing_other: '{{count}} dishes have no picture',
        none: 'Every dish has a picture',
        draw: 'Draw them',
        confirmTitle_one: 'Draw {{count}} picture?', confirmTitle_other: 'Draw {{count}} pictures?',
        confirmCost: 'That costs about {{amount}} with your provider. The app has to stay open.',
        confirmNoCost: 'Your provider charges you for it. The app has to stay open.',
        running: 'Drawing {{done}} of {{total}}',
        stop: 'Stop',
        finished_one: '{{count}} picture waits for you at the top of Dishes.', finished_other: '{{count}} pictures wait for you at the top of Dishes.',
        nothing: 'No picture turned out well. Another model may draw better.',
        problem: 'Stopped: the provider does not answer as it should. Test the key above.',
    },
    de: {
        title: 'Gerichtebilder',
        missing_one: '{{count}} Gericht hat kein Bild', missing_other: '{{count}} Gerichte haben kein Bild',
        none: 'Jedes Gericht hat ein Bild',
        draw: 'Zeichnen',
        confirmTitle_one: '{{count}} Bild zeichnen?', confirmTitle_other: '{{count}} Bilder zeichnen?',
        confirmCost: 'Das kostet beim Anbieter etwa {{amount}}. Die App muss dafür offen bleiben.',
        confirmNoCost: 'Der Anbieter berechnet es dir. Die App muss dafür offen bleiben.',
        running: 'Zeichnet {{done}} von {{total}}',
        stop: 'Stopp',
        finished_one: '{{count}} Bild wartet oben bei Gerichte auf dich.', finished_other: '{{count}} Bilder warten oben bei Gerichte auf dich.',
        nothing: 'Kein Bild ist gelungen. Ein anderes Modell zeichnet vielleicht besser.',
        problem: 'Abgebrochen: Der Anbieter antwortet nicht richtig. Teste oben den Schlüssel.',
    },
});
