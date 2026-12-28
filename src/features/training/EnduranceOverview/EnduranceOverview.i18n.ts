import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the view of a plan with endurance alone. */
export default defineTranslations('EnduranceOverview', {
    en: {
        figure: 'Front and back of the body: the stronger the tone, the more the endurance demands the muscle',
        perWeek: '{{sports}} per week', demanded: 'How much is demanded', open: 'More about {{muscle}}',
        noMuscles: 'Which muscles it demands you can say in the exercise itself.',
    },
    de: {
        figure: 'Körper von vorn und hinten: je kräftiger der Ton, desto stärker fordert die Ausdauer den Muskel',
        perWeek: '{{sports}} pro Woche', demanded: 'So stark gefordert', open: 'Mehr zu {{muscle}}',
        noMuscles: 'Welche Muskeln das fordert, kannst du bei der Übung selbst angeben.',
    },
});
