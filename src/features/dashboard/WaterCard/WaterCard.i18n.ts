import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Start's water card. */
export default defineTranslations('WaterCard', {
    en: {
        title: 'Water',
        changeGoal: 'Change goal',
        litres: '{{litres}} l',
        ofGoal: 'of {{litres}} l',
        progress: '{{glasses}} of {{goal}} glasses · {{ml}} ml each',
        reached: 'Goal reached!',
        glass: 'Glass',
        drink: 'Drink a glass, {{ml}} ml',
        undo: 'Take a glass back',
    },
    de: {
        title: 'Wasser',
        changeGoal: 'Ziel ändern',
        litres: '{{litres}} l',
        ofGoal: 'von {{litres}} l',
        progress: '{{glasses}} von {{goal}} Gläsern · je {{ml}} ml',
        reached: 'Ziel erreicht!',
        glass: 'Glas',
        drink: 'Ein Glas trinken, {{ml}} ml',
        undo: 'Ein Glas zurücknehmen',
    },
});
