import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the one card that holds everything that goes by itself on Start. */
export default defineTranslations('PassiveCard', {
    en: {
        title: 'Goes by itself',
        adjust: 'Adjust',
        hint: 'Not quite? Tap it.',
        water: 'Water', steps: 'Steps', sleep: 'Sleep', sauna: 'Sauna', stress: 'Stress',
        contacts: 'Contacts', sunscreen: 'Sunscreen', alcohol: 'Alcohol-free', smoking: 'Smoke-free',
        litres: '{{litres}} l', cycled: '{{minutes}} min cycling', hours: '{{hours}} h {{minutes}} min',
        drinks_one: '{{count}} drink', drinks_other: '{{count}} drinks',
        usual: 'Usual day', smoked: 'Smoked', bonus_one: '+{{count}} point', bonus_other: '+{{count}} points',
    },
    de: {
        title: 'Läuft von selbst',
        adjust: 'Anpassen',
        hint: 'Stimmt etwas nicht? Antippen.',
        water: 'Wasser', steps: 'Schritte', sleep: 'Schlaf', sauna: 'Sauna', stress: 'Stress',
        contacts: 'Kontakte', sunscreen: 'Sonnencreme', alcohol: 'Alkoholfrei', smoking: 'Rauchfrei',
        litres: '{{litres}} l', cycled: '{{minutes}} min Rad', hours: '{{hours}} h {{minutes}} min',
        drinks_one: '{{count}} Getränk', drinks_other: '{{count}} Getränke',
        usual: 'Normaler Tag', smoked: 'Geraucht', bonus_one: '+{{count}} Punkt', bonus_other: '+{{count}} Punkte',
    },
});
