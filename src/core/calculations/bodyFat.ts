/**
 * Body fat (#319): reading a typed value, the fat-free mass it gives, the
 * basal metabolic rate from that mass, and which measurement counts today.
 * Free of React and storage, so the app and the MCP server share it.
 */
import {
    BODY_FAT_MAX_AGE_DAYS,
    MAX_BODY_FAT_PERCENT,
    MIN_BODY_FAT_PERCENT,
} from '@core/constants';
import type { ISODate, WeightHistory } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';

// Katch–McArdle: BMR = 370 + 21.6 × fat-free mass in kg.
const KATCH_MCARDLE_BASE = 370;
const KATCH_MCARDLE_PER_KG = 21.6;

/**
 * Whether a number is a plausible body fat percentage.
 * @param percent - The value in %
 * @returns True between the lowest and highest a body has
 */
export const isBodyFatPercent = (percent: number): boolean =>
    Number.isFinite(percent) && percent >= MIN_BODY_FAT_PERCENT && percent <= MAX_BODY_FAT_PERCENT;

/**
 * Reads a typed body fat. A comma counts as the decimal mark, and a % sign may follow.
 * @param text - What the user typed
 * @returns The percentage with one decimal, or null when it is not a plausible one
 */
export const parseBodyFat = (text: string): number | null => {
    const cleaned = text.trim().replace('%', '').trim().replace(',', '.');
    if (cleaned === '') return null;
    const value = Number(cleaned);
    return isBodyFatPercent(value) ? Math.round(value * 10) / 10 : null;
};

/**
 * The fat-free mass: everything of the body but its fat.
 * @param weightKg - Body weight in kg
 * @param bodyFatPercent - Body fat in %
 * @returns The fat-free mass in kg
 */
export const fatFreeMass = (weightKg: number, bodyFatPercent: number): number =>
    weightKg * (1 - bodyFatPercent / 100);

/**
 * Basal metabolic rate from the fat-free mass (Katch–McArdle). It needs no
 * height, age or gender, and fits a lean or a heavy body better than a formula
 * that only knows the weight.
 * @param fatFreeMassKg - Fat-free mass in kg
 * @returns Rounded BMR in kcal
 */
export const calculateKatchMcArdleBMR = (fatFreeMassKg: number): number =>
    Math.round(KATCH_MCARDLE_BASE + KATCH_MCARDLE_PER_KG * fatFreeMassKg);

/**
 * The body fat that counts for the targets: that of the latest weigh-in with
 * one, if it is not older than {@link BODY_FAT_MAX_AGE_DAYS}.
 * @param history - The weight history
 * @param today - Today's date
 * @returns The body fat in %, or null when there is no recent one
 */
export const currentBodyFat = (history: WeightHistory, today: ISODate): number | null => {
    const oldestCounted = toLocalISODate(addDays(fromLocalISODate(today), -BODY_FAT_MAX_AGE_DAYS));
    let latestDate: ISODate | null = null;
    let latestPercent: number | null = null;
    for (const [date, record] of Object.entries(history)) {
        const percent = record.bodyFat?.percent;
        if (percent === undefined || !isBodyFatPercent(percent)) continue;
        if (date < oldestCounted || date > today) continue;
        if (latestDate === null || date > latestDate) {
            latestDate = date;
            latestPercent = percent;
        }
    }
    return latestPercent;
};
