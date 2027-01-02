import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the sheet that lists the running phase and the planned ones. */
export default defineTranslations('PhasePlanSheet', {
    en: {
        title: 'Plan phases',
        runsUntil: 'runs until {{date}}',
        runsFromTo: '{{start}} to {{end}}',
        overSince: 'ended on {{date}}',
        until: 'until {{date}}',
        untilWithWeight: 'until {{date}} · {{weight}} kg',
        kcal: '{{calories}} kcal',
        append: 'Add a phase',
        add: 'Adds it at the end, for {{weeks}} weeks',
        done: 'Done',
    },
    de: {
        title: 'Phasen planen',
        runsUntil: 'läuft bis {{date}}',
        runsFromTo: '{{start}} bis {{end}}',
        overSince: 'endete am {{date}}',
        until: 'bis {{date}}',
        untilWithWeight: 'bis {{date}} · {{weight}} kg',
        kcal: '{{calories}} kcal',
        append: 'Phase anhängen',
        add: 'Kommt ans Ende, für {{weeks}} Wochen',
        done: 'Fertig',
    },
});
