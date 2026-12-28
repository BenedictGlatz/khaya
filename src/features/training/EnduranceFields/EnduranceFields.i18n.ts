import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of what an exercise by minutes or rounds trains and demands. */
export default defineTranslations('EnduranceFields', {
    en: {
        trains: 'What does it train above all?', trains_strength: 'Strength', trains_endurance: 'Endurance', trains_both: 'Both', trains_mobility: 'Mobility',
        effort: 'How strenuous is it mostly?', effortHint_easy: 'You can chat without trouble.', effortHint_medium: 'You can talk, but not sing.', effortHint_hard: 'Only a few words, then you need air.',
        muscles: 'Which muscles does it demand?', musclesHint: 'Tap once for "demands it", twice for "demands it strongly".', choose: 'Choose muscles', voluntary: 'optional',
        figure: 'Front and back of the body with the demanded muscles', some: 'demanded', strong: '{{muscle}} strongly', none: 'not demanded',
        usually: '{{trains}}, mostly {{effort}}', noMuscles: 'No muscles chosen yet', change: 'Change',
    },
    de: {
        trains: 'Was trainiert es vor allem?', trains_strength: 'Kraft', trains_endurance: 'Ausdauer', trains_both: 'Beides', trains_mobility: 'Beweglichkeit',
        effort: 'Wie anstrengend ist es meistens?', effortHint_easy: 'Du kannst dich problemlos unterhalten.', effortHint_medium: 'Sprechen geht, singen nicht.', effortHint_hard: 'Nur ein paar Worte, dann brauchst du Luft.',
        muscles: 'Welche Muskeln fordert es?', musclesHint: 'Einmal tippen für „fordert es“, zweimal für „fordert es stark“.', choose: 'Muskeln auswählen', voluntary: 'freiwillig',
        figure: 'Körper von vorn und hinten mit den geforderten Muskeln', some: 'gefordert', strong: '{{muscle}} stark', none: 'nicht gefordert',
        usually: '{{trains}}, meistens {{effort}}', noMuscles: 'Noch keine Muskeln gewählt', change: 'Ändern',
    },
});
