import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Start's steps card, its tile and its sheet. */
export default defineTranslations('StepsCard', {
    en: {
        title: 'Steps',
        settings: 'Settings',
        ofGoal: 'of {{goal}}',
        cycled: '+ {{minutes}} min cycling',
        missing: '{{steps}} steps to go, or {{minutes}} min of easy cycling',
        missingShort: '{{steps}} to go\nor {{minutes}} min cycling',
        reached: 'Goal reached!',
        enter: 'Enter steps',
        walked: 'Reached the steps goal today',
        day: '{{day}}: {{steps}} steps, {{minutes}} min cycling',
        steps: 'Steps',
        cycling: 'Cycling',
        invalid: 'A whole number up to {{max}}',
        problem: 'a number is not right',
    },
    de: {
        title: 'Schritte',
        settings: 'Einstellungen',
        ofGoal: 'von {{goal}}',
        cycled: '+ {{minutes}} min Rad',
        missing: 'Noch {{steps}} Schritte oder {{minutes}} min locker Rad fahren',
        missingShort: 'Noch {{steps}}\noder {{minutes}} min Rad',
        reached: 'Ziel erreicht!',
        enter: 'Schritte eintragen',
        walked: 'Heute das Schrittziel erreicht',
        day: '{{day}}: {{steps}} Schritte, {{minutes}} min Rad',
        steps: 'Schritte',
        cycling: 'Radfahren',
        invalid: 'Eine ganze Zahl bis {{max}}',
        problem: 'eine Zahl stimmt nicht',
    },
});
