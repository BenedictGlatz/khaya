/**
 * Body fat from measurements (#319): the US Navy formula from a tape measure,
 * and the Jackson–Pollock formulas from a skinfold caliper. Free of React, so
 * the app can show the result while the fields are typed in.
 */
import type { Gender } from './calculations';
import { isBodyFatPercent } from './bodyFat';

/** Tape measurements in cm; `hip` is needed for women only. */
export interface TapeMeasurements {
    height: number;
    neck: number;
    waist: number;
    hip?: number;
}

/** The skinfold sites of the Jackson–Pollock formulas, in mm. */
export type SkinfoldSite =
    'chest' | 'midaxillary' | 'triceps' | 'subscapular' | 'abdomen' | 'suprailiac' | 'thigh';

/** Which skinfolds the formula takes: three sites (by gender) or all seven. */
export type SkinfoldMethod = 'threeSites' | 'sevenSites';

/** The skinfolds each method measures, in the order a person usually takes them. */
export const SKINFOLD_SITES: Readonly<Record<SkinfoldMethod, Readonly<Record<Gender, readonly SkinfoldSite[]>>>> = {
    threeSites: {
        M: ['chest', 'abdomen', 'thigh'],
        F: ['triceps', 'suprailiac', 'thigh'],
    },
    sevenSites: {
        M: ['chest', 'midaxillary', 'triceps', 'subscapular', 'abdomen', 'suprailiac', 'thigh'],
        F: ['chest', 'midaxillary', 'triceps', 'subscapular', 'abdomen', 'suprailiac', 'thigh'],
    },
};

// Body density (g/cm³) = a − b·S + c·S² − d·age, S the sum of the skinfolds in mm.
const JACKSON_POLLOCK: Readonly<Record<SkinfoldMethod, Readonly<Record<Gender, readonly [number, number, number, number]>>>> = {
    threeSites: {
        M: [1.10938, 0.0008267, 0.0000016, 0.0002574],
        F: [1.0994921, 0.0009929, 0.0000023, 0.0001392],
    },
    sevenSites: {
        M: [1.112, 0.00043499, 0.00000055, 0.00028826],
        F: [1.097, 0.00046971, 0.00000056, 0.00012828],
    },
};

// Siri: body fat % = 495 / density − 450. The Navy formula is written the same way.
const SIRI_NUMERATOR = 495;
const SIRI_OFFSET = 450;

// The plausible result, to one decimal, or null.
const toPercent = (percent: number): number | null =>
    (isBodyFatPercent(percent) ? Math.round(percent * 10) / 10 : null);

/**
 * Body fat by the US Navy formula, from height, neck and waist, and for women the hip.
 * @param measurements - Tape measurements in cm
 * @param gender - 'M' or 'F'
 * @returns Body fat in % with one decimal, or null when a measurement is missing or the result is implausible
 */
export const navyBodyFat = (measurements: TapeMeasurements, gender: Gender): number | null => {
    const { height, neck, waist, hip } = measurements;
    if (!(height > 0) || !(neck > 0) || !(waist > 0)) return null;
    let density: number;
    if (gender === 'F') {
        if (!hip || !(hip > 0) || waist + hip - neck <= 0) return null;
        density = 1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.221 * Math.log10(height);
    } else {
        if (waist - neck <= 0) return null;
        density = 1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(height);
    }
    return toPercent(SIRI_NUMERATOR / density - SIRI_OFFSET);
};

/**
 * Body fat by the Jackson–Pollock formula and Siri's equation.
 * @param skinfolds - Each site's skinfold in mm; the method's sites must all be there
 * @param method - Three sites or seven
 * @param gender - 'M' or 'F'
 * @param age - Age in years
 * @returns Body fat in % with one decimal, or null when a skinfold is missing or the result is implausible
 */
export const jacksonPollockBodyFat = (
    skinfolds: Partial<Record<SkinfoldSite, number>>,
    method: SkinfoldMethod,
    gender: Gender,
    age: number,
): number | null => {
    if (!(age > 0)) return null;
    let sum = 0;
    for (const site of SKINFOLD_SITES[method][gender]) {
        const millimetres = skinfolds[site];
        if (millimetres === undefined || !(millimetres > 0)) return null;
        sum += millimetres;
    }
    const [base, linear, square, perYear] = JACKSON_POLLOCK[method][gender];
    const density = base - linear * sum + square * sum * sum - perYear * age;
    return toPercent(SIRI_NUMERATOR / density - SIRI_OFFSET);
};
