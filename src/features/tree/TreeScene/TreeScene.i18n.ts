import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the tree and its stages. */
export default defineTranslations('TreeScene', {
    en: {
        moon: 'Moon tree', curl: 'Curl tree', lantern: 'Lantern tree',
        heading: '{{tree}}, {{stage}}', metres: '{{metres}} m', today: 'Today +{{metres}} m',
        grownCm: '+{{cm}} cm', grownMetres: '+{{metres}} m', points_one: '{{count}} point', points_other: '{{count}} points',
        hint: 'Tap the tree to water it.', waterTree_one: 'Water the {{tree}} with {{count}} point', waterTree_other: 'Water the {{tree}} with {{count}} points',
        nowHigh: 'Now {{metres}} m.', loadFailed: 'Your tree could not be loaded. Tap to try again.',
        seed: 'Seed', sprout: 'Sprout', seedling: 'Seedling', sapling: 'Sapling', youngTree: 'Young tree',
        year1: '1 year', years5: '5 years', years20: '20 years', years50: '50 years',
        sproutReached: 'Your seed has come up.', seedlingReached: 'It has its first real leaves.', saplingReached: 'Your seedling has become a tree.',
        youngTreeReached: 'It now stands firmly on its roots.', year1Reached: 'So many good days are already in it.',
        years5Reached: 'It is this tall because you kept going.', years20Reached: 'There is a lot of your patience in this crown.',
        years50Reached: 'You have raised this tree.',
    },
    de: {
        moon: 'Mondbaum', curl: 'Kringelbaum', lantern: 'Laternenbaum',
        heading: '{{tree}}, {{stage}}', metres: '{{metres}} m', today: 'Heute +{{metres}} m',
        grownCm: '+{{cm}} cm', grownMetres: '+{{metres}} m', points_one: '{{count}} Punkt', points_other: '{{count}} Punkte',
        hint: 'Tippe auf den Baum, um ihn zu gießen.', waterTree_one: '{{tree}} mit {{count}} Punkt gießen', waterTree_other: '{{tree}} mit {{count}} Punkten gießen',
        nowHigh: 'Jetzt {{metres}} m.', loadFailed: 'Dein Baum konnte nicht geladen werden. Tippe, um es noch einmal zu versuchen.',
        seed: 'Samen', sprout: 'Keimling', seedling: 'Setzling', sapling: 'Jungbaum', youngTree: 'Junger Baum',
        year1: '1 Jahr', years5: '5 Jahre', years20: '20 Jahre', years50: '50 Jahre',
        sproutReached: 'Deine Saat ist aufgegangen.', seedlingReached: 'Er trägt seine ersten richtigen Blätter.', saplingReached: 'Aus deinem Setzling ist ein Baum geworden.',
        youngTreeReached: 'Er steht jetzt fest auf seinen Wurzeln.', year1Reached: 'So viele gute Tage stecken schon in ihm.',
        years5Reached: 'Er ist so groß, weil du drangeblieben bist.', years20Reached: 'In dieser Krone steckt viel Geduld von dir.',
        years50Reached: 'Diesen Baum hast du groß gezogen.',
    },
});
