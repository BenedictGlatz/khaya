import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the choice between weak and strong points. */
export default defineTranslations('FocusPicker', {
    en: {
        weak: 'Weak', normal: 'Normal', strong: 'Strong',
        weakHint: 'More sets here, and about as many fewer for your strong muscles. Best bring up only 1–2 muscles at a time.',
        strongHint: 'Fewer sets are enough here, which leaves room for your weak points.',
    },
    de: {
        weak: 'Schwach', normal: 'Normal', strong: 'Stark',
        weakHint: 'Hier mehr Sätze, dafür etwa gleich viele weniger bei deinen starken Muskeln. Am besten nur 1–2 Muskeln gleichzeitig aufholen.',
        strongHint: 'Hier reichen weniger Sätze. Das schafft Platz für deine Schwachstellen.',
    },
});
