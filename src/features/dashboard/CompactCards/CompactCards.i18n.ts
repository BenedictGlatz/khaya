import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Start's cards as small tiles. */
export default defineTranslations('CompactCards', {
    en: {
        today: 'Today',
        weight: 'Weight',
        water: 'Water',
        stress: 'Stress',
        caloriesOf: 'of {{target}} kcal',
        litres: '{{litres}} l',
        litresOf: 'of {{litres}} l',
        reached: 'Goal reached!',
        drink: 'Drink a glass, {{ml}} ml',
        noWeight: '--',
        change: '{{kg}} kg',
        noChange: 'Unchanged',
        noStress: '--',
        rate: 'Rate it',
    },
    de: {
        today: 'Heute',
        weight: 'Gewicht',
        water: 'Wasser',
        stress: 'Stress',
        caloriesOf: 'von {{target}} kcal',
        litres: '{{litres}} l',
        litresOf: 'von {{litres}} l',
        reached: 'Ziel erreicht!',
        drink: 'Ein Glas trinken, {{ml}} ml',
        noWeight: '--',
        change: '{{kg}} kg',
        noChange: 'Unverändert',
        noStress: '--',
        rate: 'Eintragen',
    },
});
