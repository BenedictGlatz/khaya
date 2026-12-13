/**
 * Guards for every translation in the app:
 * - each `<Name>.i18n.ts` has the same keys in `en` and `de`, no empty text,
 *   the same `{{placeholders}}` in both languages, and a namespace of its own;
 * - the remaining `translation.json` files have the same keys;
 * - `defineTranslations()` really registers its namespace with i18next.
 *
 * The type of `defineTranslations()` already rejects a missing German key;
 * this test also catches what types cannot see, such as a placeholder
 * spelled differently in one language.
 */
import fs from 'fs';
import path from 'path';
import i18n from './i18n';
import { defineTranslations } from './defineTranslations';
import type { Translations } from './defineTranslations';
import type { TranslateFunction } from './useTranslations';
import enJson from './locales/en/translation.json';
import deJson from './locales/de/translation.json';

const SRC_ROOT = path.resolve(__dirname, '..');

// Every *.i18n.ts file under src/, found on disk so a new one is covered automatically.
const findTranslationFiles = (directory: string): string[] => {
    const found: string[] = [];
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const fullPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            found.push(...findTranslationFiles(fullPath));
        } else if (entry.name.endsWith('.i18n.ts')) {
            found.push(fullPath);
        }
    }
    return found;
};

// All leaf keys of a nested JSON table, dotted ("cart.title").
const flattenKeys = (table: object, prefix = ''): string[] => {
    const keys: string[] = [];
    for (const [key, value] of Object.entries(table)) {
        if (value !== null && typeof value === 'object') {
            keys.push(...flattenKeys(value, `${prefix}${key}.`));
        } else {
            keys.push(`${prefix}${key}`);
        }
    }
    return keys.sort();
};

// The {{placeholders}} a text interpolates, sorted.
const placeholdersOf = (text: string): string[] =>
    (text.match(/\{\{\s*[\w.]+\s*\}\}/g) ?? []).map(match => match.replace(/[{}\s]/g, '')).sort();

const translationFiles = findTranslationFiles(SRC_ROOT);
const loadedTranslations = translationFiles.map(file => ({
    file: path.relative(SRC_ROOT, file),
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded by a path found at runtime
    strings: require(file).default as Translations<string>,
}));

describe('component translations (*.i18n.ts)', () => {
    it('finds the shared common namespace', () => {
        expect(loadedTranslations.map(item => item.strings.namespace)).toContain('common');
    });

    it('gives every file its own namespace', () => {
        const namespaces = loadedTranslations.map(item => item.strings.namespace);
        expect(new Set(namespaces).size).toBe(namespaces.length);
    });

    it.each(loadedTranslations)('$file has the same keys, non-empty texts and placeholders in en and de', ({ strings }) => {
        expect(Object.keys(strings.de).sort()).toEqual(Object.keys(strings.en).sort());
        for (const key of Object.keys(strings.en)) {
            const english = strings.en[key] ?? '';
            const german = strings.de[key] ?? '';
            expect(english.trim()).not.toBe('');
            expect(german.trim()).not.toBe('');
            expect(placeholdersOf(german)).toEqual(placeholdersOf(english));
        }
    });
});

describe('translation.json', () => {
    it('has the same keys in en and de', () => {
        expect(flattenKeys(deJson)).toEqual(flattenKeys(enJson));
    });
});

describe('defineTranslations', () => {
    it('registers the namespace in both languages', () => {
        const strings = defineTranslations('TranslationsTestNamespace', {
            en: { greeting: 'Hello {{name}}' },
            de: { greeting: 'Hallo {{name}}' },
        });
        expect(strings.namespace).toBe('TranslationsTestNamespace');
        expect(i18n.getFixedT('en', 'TranslationsTestNamespace')('greeting', { name: 'Ana' })).toBe('Hello Ana');
        expect(i18n.getFixedT('de', 'TranslationsTestNamespace')('greeting', { name: 'Ana' })).toBe('Hallo Ana');
    });

    it('makes the common words reachable with the namespace prefix', () => {
        expect(i18n.getFixedT('de')('common:cancel')).toBe('Abbrechen');
    });

    it('rejects a German table whose keys differ from the English one (checked by tsc)', () => {
        defineTranslations('TranslationsTestMissing', {
            en: { a: 'A', b: 'B' },
            // @ts-expect-error -- German lacks the key `b`
            de: { a: 'A' },
        });
        defineTranslations('TranslationsTestExtra', {
            en: { a: 'A' },
            // @ts-expect-error -- German has a key English does not
            de: { a: 'A', extra: 'X' },
        });
        expect(true).toBe(true);
    });

    it('types t() to the file\'s own keys, their plural base and the common words (checked by tsc)', () => {
        const typedT: TranslateFunction<'title' | 'items_one' | 'items_other'> = key => key;
        expect(typedT('title')).toBe('title');
        expect(typedT('items', { count: 2 })).toBe('items');
        expect(typedT('common:cancel')).toBe('common:cancel');
        // @ts-expect-error -- not a key of this file
        typedT('subtitle');
        // @ts-expect-error -- not a common word
        typedT('common:nope');
    });
});
