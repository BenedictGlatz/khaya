// A sauna session and the water it costs (#433, ADR 0044). Pure, so the cards and the settings work it out alike.
import {
    BODY_TEMPERATURE, MAX_SAUNA_EXTRA_GLASSES, SAUNA_MINUTES, SAUNA_REFERENCE_TEMPERATURE, SAUNA_SWEAT_ML_PER_MINUTE, SAUNA_TEMPERATURE,
    USUAL_SAUNA_SESSION, WATER_GLASS_ML,
} from '@core/constants';

/** A day's time in the sauna: all rounds together, without the breaks. */
export interface SaunaSession {
    minutes: number;
    /** The air's temperature in °C. */
    temperature: number;
}

const clamp = (value: number, limits: { min: number; max: number }): number => Math.min(limits.max, Math.max(limits.min, value));

/**
 * Makes a stored session safe to use.
 * @param stored - Whatever was stored
 * @returns The session within the limits, or null when there is none
 */
export const readSaunaSession = (stored: unknown): SaunaSession | null => {
    if (typeof stored !== 'object' || stored === null) return null;
    const { minutes, temperature } = stored as Record<string, unknown>;
    if (typeof minutes !== 'number' || typeof temperature !== 'number' || !Number.isFinite(minutes) || !Number.isFinite(temperature)) return null;
    return { minutes: clamp(minutes, SAUNA_MINUTES), temperature: clamp(temperature, SAUNA_TEMPERATURE) };
};

/**
 * The usual session, the default one until the user sets their own.
 * @param stored - Whatever was stored
 * @returns The session
 */
export const normalizeUsualSauna = (stored: unknown): SaunaSession => readSaunaSession(stored) ?? { ...USUAL_SAUNA_SESSION };

/**
 * Whether two sessions are the same.
 * @param one - A session
 * @param other - Another one
 * @returns True for the same minutes and temperature
 */
export const sameSauna = (one: SaunaSession, other: SaunaSession): boolean =>
    one.minutes === other.minutes && one.temperature === other.temperature;

/**
 * How much more to drink for a session: what is sweated out in that time, more the hotter it is.
 * A rule of thumb around measured averages; people differ several times over.
 * @param session - The session, or null for none
 * @returns The extra in whole glasses, at least one for any session
 */
export const saunaExtraGlasses = (session: SaunaSession | null): number => {
    if (!session) return 0;
    // The body takes up heat by how much hotter the air is than the body.
    const heat = (session.temperature - BODY_TEMPERATURE) / (SAUNA_REFERENCE_TEMPERATURE - BODY_TEMPERATURE);
    const sweatMl = SAUNA_SWEAT_ML_PER_MINUTE * session.minutes * heat;
    return Math.min(MAX_SAUNA_EXTRA_GLASSES, Math.max(1, Math.round(sweatMl / WATER_GLASS_ML)));
};
