import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Start's water card. */
export default defineTranslations('WaterCard', {
    en: {
        title: 'Water',
        changeGoal: 'Change goal',
        litres: '{{litres}} l',
        ofGoal: 'of {{litres}} l',
        toDrink: 'to drink today',
        drunk: 'Drank enough today',
        progress: '{{glasses}} of {{goal}} glasses · {{ml}} ml each',
        reached: 'Goal reached!',
        glass: 'Glass',
        drink: 'Drink a glass, {{ml}} ml',
        undo: 'Take a glass back',
        fillUp: 'Hold to fill up to the goal',
        empty: 'Hold to take all glasses back',
        activity: '{{litres}} l of it for activity',
        sauna: '{{litres}} l of it for the sauna',
    },
    de: {
        title: 'Wasser',
        changeGoal: 'Ziel ändern',
        litres: '{{litres}} l',
        ofGoal: 'von {{litres}} l',
        progress: '{{glasses}} von {{goal}} Gläsern · je {{ml}} ml',
        toDrink: 'heute trinken',
        drunk: 'Heute genug getrunken',
        reached: 'Ziel erreicht!',
        glass: 'Glas',
        drink: 'Ein Glas trinken, {{ml}} ml',
        undo: 'Ein Glas zurücknehmen',
        fillUp: 'Halten füllt bis zum Ziel auf',
        empty: 'Halten nimmt alle Gläser zurück',
        activity: 'davon {{litres}} l für Aktivität',
        sauna: 'davon {{litres}} l für die Sauna',
    },
});
