import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the seed choice. The trees' names are in TreeScene.i18n.ts. */
export default defineTranslations('SeedChoice', {
    en: {
        intro: 'There are three seeds in this sack. One of them is yours.', openSack: 'Open the sack', tapSack: 'Tap the sack.',
        question: 'Which one will you take?', tapSeed: 'Tap a seed.',
        moonSeed: 'Seed with a light blue ball', curlSeed: 'Seed with a pink star', lanternSeed: 'Seed with a yellow core',
        lookAt: 'Look at the {{tree}}', plant: 'Plant this seed', forGood: 'After that it is yours. You cannot swap it any more.',
    },
    de: {
        intro: 'In diesem Sack stecken drei Saaten. Eine davon gehört dir.', openSack: 'Sack öffnen', tapSack: 'Tippe auf den Sack.',
        question: 'Welche nimmst du?', tapSeed: 'Tippe eine Saat an.',
        moonSeed: 'Saat mit hellblauer Kugel', curlSeed: 'Saat mit rosa Stern', lanternSeed: 'Saat mit gelbem Kern',
        lookAt: 'Zum {{tree}} wechseln', plant: 'Diese Saat pflanzen', forGood: 'Danach gehört sie dir. Tauschen geht dann nicht mehr.',
    },
});
