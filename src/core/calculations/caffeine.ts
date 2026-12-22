// How much caffeine is still in the body, and from when it suggests going to bed (#332, ADR 0035).
// Pure, so everything works it out from the same stored intakes.
import {
    CAFFEINE_HALF_LIFE_LIMITS,
    CAFFEINE_THRESHOLD_LIMITS,
    DEFAULT_CAFFEINE_HALF_LIFE_HOURS,
    DEFAULT_CAFFEINE_THRESHOLD_MG,
    MAX_CAFFEINE_INTAKE_MG,
} from '@core/constants';
import type { ISODate } from '@core/storage/types';
import { addDays, toLocalISODate } from '@core/utils/dates';

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const BEDTIME_STEP_MS = 5 * MS_PER_MINUTE;

/** A drink the caffeine sheet offers with a usual amount. */
export type CaffeineDrink = 'espresso' | 'coffee' | 'blackTea' | 'energyDrink' | 'preWorkout' | 'capsule';

/**
 * The usual amounts in mg. Espresso (60 ml), filter coffee (200 ml), tea (220 ml) and energy drink
 * (250 ml, 320 mg per litre) are EFSA's figures; pre-workouts vary a lot, 200 mg is a common serving,
 * and so it is for a capsule.
 */
export const CAFFEINE_DRINKS: readonly { key: CaffeineDrink; mg: number }[] = [
    { key: 'espresso', mg: 80 },
    { key: 'coffee', mg: 90 },
    { key: 'blackTea', mg: 50 },
    { key: 'energyDrink', mg: 80 },
    { key: 'preWorkout', mg: 200 },
    { key: 'capsule', mg: 200 },
];

/** Some caffeine taken at one moment. */
export interface CaffeineIntake {
    id: string;
    /** When, as an ISO timestamp. */
    at: string;
    mg: number;
    /** Which of the offered drinks it was; absent for an amount typed in. */
    drink?: CaffeineDrink;
}

/** What the user can set for the caffeine card. */
export interface CaffeineSettings {
    /** How long the body takes to break down half of the caffeine. */
    halfLifeHours: number;
    /** With this much left or less, going to bed is suggested. */
    thresholdMg: number;
}

/** The settings until the user changes them. */
export const DEFAULT_CAFFEINE_SETTINGS: Readonly<CaffeineSettings> = {
    halfLifeHours: DEFAULT_CAFFEINE_HALF_LIFE_HOURS,
    thresholdMg: DEFAULT_CAFFEINE_THRESHOLD_MG,
};

// A stored number within its limits, or the default for anything else.
const withinLimits = (value: unknown, limits: { min: number; max: number }, fallback: number): number =>
    typeof value === 'number' && Number.isFinite(value) ? Math.min(limits.max, Math.max(limits.min, value)) : fallback;

/**
 * Makes stored caffeine settings safe to use.
 * @param stored - Whatever was stored, possibly nothing
 * @returns Complete settings within their limits
 */
export const normalizeCaffeineSettings = (stored: unknown): CaffeineSettings => {
    const { halfLifeHours, thresholdMg } = (typeof stored === 'object' && stored !== null ? stored : {}) as Record<string, unknown>;
    return {
        halfLifeHours: withinLimits(halfLifeHours, CAFFEINE_HALF_LIFE_LIMITS, DEFAULT_CAFFEINE_HALF_LIFE_HOURS),
        thresholdMg: withinLimits(thresholdMg, CAFFEINE_THRESHOLD_LIMITS, DEFAULT_CAFFEINE_THRESHOLD_MG),
    };
};

/**
 * Reads the intakes stored with a day, leaving out anything that is not one.
 * @param value - Whatever the day's tracking data holds
 * @returns The intakes
 */
export const readCaffeineIntakes = (value: unknown): CaffeineIntake[] => {
    const intakes: CaffeineIntake[] = [];
    for (const entry of Array.isArray(value) ? value : []) {
        if (typeof entry !== 'object' || entry === null) continue;
        const { id, at, mg, drink } = entry as Record<string, unknown>;
        if (typeof id !== 'string' || typeof at !== 'string' || Number.isNaN(Date.parse(at))) continue;
        if (typeof mg !== 'number' || !Number.isFinite(mg) || mg <= 0) continue;
        const knownDrink = CAFFEINE_DRINKS.find(offered => offered.key === drink)?.key;
        intakes.push({ id, at, mg, ...(knownDrink ? { drink: knownDrink } : {}) });
    }
    return intakes;
};

/**
 * The caffeine still in the body: each intake halves once per half-life. It counts in full from the
 * moment it is taken; the up to 45 minutes until the body has absorbed it are left out.
 * @param intakes - The intakes, in any order
 * @param now - The moment to work it out for; later intakes do not count
 * @param halfLifeHours - The half-life in hours
 * @returns The amount in mg
 */
export const caffeineInBody = (intakes: readonly CaffeineIntake[], now: Date, halfLifeHours: number): number => {
    let total = 0;
    for (const intake of intakes) {
        const hoursSince = (now.getTime() - Date.parse(intake.at)) / MS_PER_HOUR;
        if (hoursSince >= 0) total += intake.mg * 0.5 ** (hoursSince / halfLifeHours);
    }
    return total;
};

/**
 * The earliest bedtime the caffeine suggests: when what is left has fallen to the threshold.
 * @param mgInBody - The caffeine in the body now, in mg
 * @param now - The current moment
 * @param settings - The half-life and the threshold
 * @returns The moment, rounded up to five minutes, or null when it is low enough already
 */
export const caffeineBedtime = (mgInBody: number, now: Date, settings: Readonly<CaffeineSettings>): Date | null => {
    if (mgInBody <= settings.thresholdMg) return null;
    const hoursLeft = settings.halfLifeHours * Math.log2(mgInBody / settings.thresholdMg);
    const moment = now.getTime() + hoursLeft * MS_PER_HOUR;
    return new Date(Math.ceil(moment / BEDTIME_STEP_MS) * BEDTIME_STEP_MS);
};

/**
 * The days whose intakes can still matter: today and the two before. After two days even the
 * longest half-life leaves less than 4 % of an intake.
 * @param now - The current moment
 * @returns The local dates, today first
 */
export const caffeineDays = (now: Date): ISODate[] => [0, -1, -2].map(offset => toLocalISODate(addDays(now, offset)));

// "8:30", "8.30", "0830" or "830": the colon is optional, as a phone's number pad has none.
const CLOCK_TIME_PATTERN = /^(\d{1,2})[:.]?(\d{2})$/;

/**
 * Reads a typed clock time as the last moment the clock showed it: today, or yesterday for a
 * time that has not come yet today.
 * @param text - The time as typed
 * @param now - The current moment
 * @returns The moment, or null when the text is no clock time
 */
export const parsePastClockTime = (text: string, now: Date): Date | null => {
    const match = CLOCK_TIME_PATTERN.exec(text.trim());
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59) return null;
    const moment = new Date(now);
    moment.setHours(hours, minutes, 0, 0);
    return moment.getTime() > now.getTime() ? addDays(moment, -1) : moment;
};

/**
 * A moment's clock time, such as "08:30".
 * @param date - Any moment
 * @returns Hours and minutes in the device's time zone
 */
export const formatClockTime = (date: Date): string =>
    `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

/**
 * Reads a typed amount of caffeine.
 * @param text - The amount as typed
 * @returns Whole mg, or null when it is no plausible amount
 */
export const parseCaffeineMg = (text: string): number | null => {
    const mg = Math.round(Number(text.trim().replace(',', '.')));
    return mg >= 1 && mg <= MAX_CAFFEINE_INTAKE_MG ? mg : null;
};
