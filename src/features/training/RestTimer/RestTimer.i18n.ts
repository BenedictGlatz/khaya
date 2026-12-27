import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the rest between two sets. */
export default defineTranslations('RestTimer', {
    en: { rest: 'Rest', extend: '+ {{seconds}} s', goOn: 'Go on', chooseOther: 'Choose another exercise', enlarge: 'Rest, {{time}} left. Shows it large.', shrink: 'Makes the rest small' },
    de: { rest: 'Pause', extend: '+ {{seconds}} s', goOn: 'Weiter', chooseOther: 'Andere Übung wählen', enlarge: 'Pause, noch {{time}}. Zeigt sie groß.', shrink: 'Macht die Pause klein' },
});
