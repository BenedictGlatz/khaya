/**
 * The vitamins, minerals and fatty acids the app follows (#528, ADR 0076), with
 * the reference amounts and upper limits it compares them with. To follow one
 * more, add its key here and its name in `common.i18n.ts`; nothing else lists them.
 *
 * Every figure was read in the EFSA report named beside it, not written from
 * memory. They hold for healthy adults who are neither pregnant nor breastfeeding.
 */

/** Every nutrient, in the order the app lists them. */
export const MICRONUTRIENT_KEYS = [
    'vitaminD', 'vitaminB12', 'folate', 'vitaminC',
    'magnesium', 'calcium', 'iron', 'zinc', 'iodine', 'selenium', 'potassium',
    'omega3',
] as const;

/** One of the nutrients the app follows. */
export type MicronutrientKey = typeof MICRONUTRIENT_KEYS[number];

/** The unit a nutrient is counted in. */
export type MicronutrientUnit = 'µg' | 'mg';

/** EFSA, Dietary Reference Values for nutrients, summary report (2017:e15121), tables 2, 5, 7, 9 and 11. */
export const EFSA_REFERENCE_URL = 'https://www.efsa.europa.eu/sites/default/files/2017_09_DRVs_summary_report.pdf';
/** EFSA, Overview on Tolerable Upper Intake Levels, version 11 (August 2025), tables 1 to 4. */
export const EFSA_UPPER_LIMIT_URL = 'https://www.efsa.europa.eu/sites/default/files/2024-05/ul-summary-report.pdf';

/** What an adult should get per day, by sex, and by age where the source differs. */
export interface ReferenceAmount {
    men: number;
    women: number;
    /** For both sexes below 25, where EFSA has a value of its own. */
    below25?: number;
    /** For women after menopause; the app knows only the age, see {@link POSTMENOPAUSAL_AGE}. */
    womenAfterMenopause?: number;
    source: string;
}

/** The most an adult should get per day over a long time. */
export interface UpperLimit {
    amount: number;
    /** `total` counts food and supplements, `added` only what supplements and fortified food add. */
    counts: 'total' | 'added';
    source: string;
}

/** A nutrient's unit and the figures it is compared with. */
export interface MicronutrientInfo {
    unit: MicronutrientUnit;
    reference: ReferenceAmount;
    /** Null where EFSA sets none. */
    upperLimit: UpperLimit | null;
}

/** Reference amounts and limits are for adults only. */
export const ADULT_AGE = 18;
/** Below this age EFSA asks for a little more calcium. */
export const YOUNG_ADULT_END_AGE = 25;
/**
 * From this age a woman counts as past menopause. EFSA names no age; the German-speaking societies
 * drew the line for iron at 51 (D-A-CH 2015, as quoted by the BfR:
 * https://www.bfr.bund.de/cm/343/hoechstmengenvorschlaege-fuer-eisen-in-lebensmitteln-inklusive-nahrungsergaenzungsmitteln.pdf).
 */
export const POSTMENOPAUSAL_AGE = 51;
/**
 * Below this share of the reference the app says an amount could be low. Our own choice, not EFSA's:
 * a reference covers nearly everyone, so a little less is no sign of a lack. The average need
 * EFSA gives for folate, 250 of 330 µg, is about this share.
 */
export const LOW_SHARE_OF_REFERENCE = 0.75;

const sameForAll = (amount: number): ReferenceAmount => ({ men: amount, women: amount, source: EFSA_REFERENCE_URL });
const upTo = (amount: number, counts: UpperLimit['counts']): UpperLimit => ({ amount, counts, source: EFSA_UPPER_LIMIT_URL });

/** Every nutrient's unit, reference amount and upper limit. */
export const MICRONUTRIENTS: Readonly<Record<MicronutrientKey, MicronutrientInfo>> = {
    // Adequate intake 15 µg (section 5.12).
    vitaminD: { unit: 'µg', reference: sameForAll(15), upperLimit: upTo(100, 'total') },
    // Adequate intake 4 µg (section 5.3); no upper limit, as no harm is known.
    vitaminB12: { unit: 'µg', reference: sameForAll(4), upperLimit: null },
    // 330 µg as folate equivalents (section 5.4). The limit is for folic acid that was added, not for food's own folate.
    folate: { unit: 'µg', reference: sameForAll(330), upperLimit: upTo(1000, 'added') },
    // Section 5.11; no upper limit, for lack of data.
    vitaminC: { unit: 'mg', reference: { men: 110, women: 95, source: EFSA_REFERENCE_URL }, upperLimit: null },
    // Adequate intake (section 4.7). The limit is for added magnesium, not for food's own.
    magnesium: { unit: 'mg', reference: { men: 350, women: 300, source: EFSA_REFERENCE_URL }, upperLimit: upTo(250, 'added') },
    // Section 4.1: 1,000 mg from 18 to 24, 950 mg from 25.
    calcium: { unit: 'mg', reference: { ...sameForAll(950), below25: 1000 }, upperLimit: upTo(2500, 'total') },
    // Section 4.6. EFSA sets no upper limit but a "safe level of intake", food and supplements together.
    iron: { unit: 'mg', reference: { men: 11, women: 16, womenAfterMenopause: 11, source: EFSA_REFERENCE_URL }, upperLimit: upTo(40, 'total') },
    // Section 4.13. The need grows with phytate, from whole grains and pulses: 9.4 to 16.3 mg for men,
    // 7.5 to 12.7 mg for women. These are the values at 600 mg phytate a day, the second of EFSA's four steps.
    zinc: { unit: 'mg', reference: { men: 11.7, women: 9.3, source: EFSA_REFERENCE_URL }, upperLimit: upTo(25, 'total') },
    // Adequate intake (section 4.5).
    iodine: { unit: 'µg', reference: sameForAll(150), upperLimit: upTo(600, 'total') },
    // Adequate intake (section 4.12).
    selenium: { unit: 'µg', reference: sameForAll(70), upperLimit: upTo(255, 'total') },
    // Adequate intake (section 4.11); no upper limit, for lack of data.
    potassium: { unit: 'mg', reference: sameForAll(3500), upperLimit: null },
    // EPA and DHA together, adequate intake (table 2); no upper limit, for lack of data.
    omega3: { unit: 'mg', reference: sameForAll(250), upperLimit: null },
};
