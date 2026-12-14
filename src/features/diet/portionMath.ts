/**
 * The arithmetic of the portion slider (#180): a planned meal's portions in
 * steps of 0.1, and where on the slider a portion count sits. Free of React,
 * so it is tested on its own.
 */
import { PORTION_MIN, PORTION_SLIDER_MAX, PORTION_STEP } from '@core/constants';

// Portions are kept in tenths, so 0.1 + 0.2 shows as 0.3 and not 0.30000000000000004.
const STEPS_PER_PORTION = Math.round(1 / PORTION_STEP);

/**
 * Rounds a portion count to the slider's step and keeps it within its ends.
 * @param portions - Any portion count
 * @param max - The slider's right end
 * @returns The nearest allowed count
 */
export const snapPortion = (portions: number, max: number): number => {
    const stepped = Math.round(portions * STEPS_PER_PORTION) / STEPS_PER_PORTION;
    return Math.min(max, Math.max(PORTION_MIN, stepped));
};

/**
 * The slider's right end for a meal: normally 3 portions, more when the meal
 * already has more, so opening the slider never cuts it down.
 * @param current - The meal's portions now
 * @returns The largest count the slider offers
 */
export const sliderMaxFor = (current: number): number => Math.max(PORTION_SLIDER_MAX, Math.ceil(current));

/**
 * The portion count at a point of the slider's track.
 * @param x - Distance from the track's left end, in pixels
 * @param width - The track's width, in pixels
 * @param max - The slider's right end
 * @returns The portions there, in steps of 0.1
 */
export const portionAtPosition = (x: number, width: number, max: number): number => {
    if (width <= 0) return PORTION_MIN;
    const share = Math.min(1, Math.max(0, x / width));
    return snapPortion(PORTION_MIN + share * (max - PORTION_MIN), max);
};

/**
 * Where on the track a portion count sits, the reverse of {@link portionAtPosition}.
 * @param portions - The portion count
 * @param width - The track's width, in pixels
 * @param max - The slider's right end
 * @returns Distance from the track's left end, in pixels
 */
export const positionOfPortion = (portions: number, width: number, max: number): number => {
    const share = (snapPortion(portions, max) - PORTION_MIN) / (max - PORTION_MIN);
    return share * width;
};

/**
 * A portion count as people read it: at most one decimal, in the language's
 * own way (1.5 in English, 1,5 in German).
 * @param portions - The portion count
 * @param locale - The app's language, such as 'de'
 * @returns The count as text, without the "x"
 */
export const formatPortion = (portions: number, locale: string): string =>
    portions.toLocaleString(locale, { maximumFractionDigits: 1 });
