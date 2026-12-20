import {
    calculateBMR,
    calculateTDEE,
    calculateTargetCalories,
    calculateAge,
    calculateMacros,
    normalizeGoalPhase,
    normalizePhasePercents,
    normalizeProteinPerKg,
    normalizeRangeLimiters,
    ACTIVITY_LEVELS,
    DEFAULT_GOAL_PHASE,
    DEFAULT_PHASE_PERCENTS,
    DEFAULT_RANGE_LIMITERS,
} from './calculations';
import { toLocalISODate } from '@core/utils/dates';

// --- calculateBMR ---
describe('calculateBMR', () => {
    it('calculates BMR for male correctly', () => {
        // Harris-Benedict: 66.473 + 13.752*80 + 5.003*180 - 6.755*25
        const expected = Math.round(66.473 + (13.752 * 80) + (5.003 * 180) - (6.755 * 25));
        expect(calculateBMR(80, 180, 25, 'M')).toBe(expected);
    });

    it('calculates BMR for female correctly', () => {
        // Harris-Benedict: 655.096 + 9.563*60 + 1.850*165 - 4.676*30
        const expected = Math.round(655.096 + (9.563 * 60) + (1.850 * 165) - (4.676 * 30));
        expect(calculateBMR(60, 165, 30, 'F')).toBe(expected);
    });

    it('returns 0 when weight is missing', () => {
        expect(calculateBMR(0, 180, 25, 'M')).toBe(0);
    });

    it('returns 0 when height is missing', () => {
        expect(calculateBMR(80, 0, 25, 'M')).toBe(0);
    });

    it('returns 0 when age is missing', () => {
        expect(calculateBMR(80, 180, 0, 'M')).toBe(0);
    });

    it('defaults to male when gender is not F', () => {
        const male = calculateBMR(80, 180, 25, 'M');
        const other = calculateBMR(80, 180, 25, 'X');
        expect(other).toBe(male);
    });

    it('returns a rounded integer', () => {
        const result = calculateBMR(75, 175, 28, 'M');
        expect(result).toBe(Math.round(result));
    });
});

// --- calculateTDEE ---
describe('calculateTDEE', () => {
    const bmr = 1800;

    it('calculates TDEE with default activities summing to 24h', () => {
        const result = calculateTDEE(bmr, { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 });
        expect(result).toBeGreaterThan(0);
        expect(result).toBe(Math.round(result));
    });

    it('returns 0 when bmr is 0', () => {
        expect(calculateTDEE(0, { sleep: 8, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 })).toBe(0);
    });

    it('returns 0 when bmr is negative', () => {
        expect(calculateTDEE(-100, { sleep: 8, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 })).toBe(0);
    });

    it('returns 0 when activity hours do not sum to 24', () => {
        expect(calculateTDEE(bmr, { sleep: 10, sit: 10, sitWalk: 0, walkStand: 0, stressful: 0, sitLie: 0 })).toBe(0);
    });

    it('uses default activity values when activities is null', () => {
        // Default: sleep=8, sitLie=0, sit=9, sitWalk=3, walkStand=2, stressful=2 = 24
        const result = calculateTDEE(bmr, null);
        expect(result).toBeGreaterThan(0);
    });

    it('calculates correct PAL-weighted result', () => {
        const activities = { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 };
        const pal = (
            8 * ACTIVITY_LEVELS.sleep +
            0 * ACTIVITY_LEVELS.sitLie +
            9 * ACTIVITY_LEVELS.sit +
            3 * ACTIVITY_LEVELS.sitWalk +
            2 * ACTIVITY_LEVELS.walkStand +
            2 * ACTIVITY_LEVELS.stressful
        ) / 24;
        expect(calculateTDEE(bmr, activities)).toBe(Math.round(bmr * pal));
    });
});

// --- calculateTargetCalories ---
describe('calculateTargetCalories', () => {
    const tdee = 2500;

    it('returns maintenance calories by default', () => {
        const result = calculateTargetCalories(tdee);
        expect(result).toBeGreaterThan(tdee * 0.9);
    });

    it('returns higher calories for bulk phase', () => {
        const maintenance = calculateTargetCalories(tdee, 'maintenance');
        const bulk = calculateTargetCalories(tdee, 'bulk');
        expect(bulk).toBeGreaterThan(maintenance);
    });

    it('returns lower calories for cut phase', () => {
        const maintenance = calculateTargetCalories(tdee, 'maintenance');
        const cut = calculateTargetCalories(tdee, 'cut');
        expect(cut).toBeLessThan(maintenance);
    });

    it('applies adjustment value', () => {
        const base = calculateTargetCalories(tdee, 'maintenance', 0);
        const adjusted = calculateTargetCalories(tdee, 'maintenance', 200);
        expect(adjusted).toBe(base + 200);
    });

    it('never returns below 1200', () => {
        expect(calculateTargetCalories(500, 'cut', -1000)).toBe(1200);
    });

    it('accepts custom phasePercents', () => {
        const custom = { bulk: 20, cut: -30, maintenance: 0 };
        const result = calculateTargetCalories(tdee, 'bulk', 0, custom);
        expect(result).toBe(Math.max(1200, Math.round(tdee * 1.20)));
    });
});

// --- calculateAge ---
describe('calculateAge', () => {
    it('calculates age correctly', () => {
        const today = new Date();
        const birthday = new Date(today.getFullYear() - 30, today.getMonth(), today.getDate());
        expect(calculateAge(birthday.toISOString())).toBe(30);
    });

    it('reads a birthday stored as DD.MM.YYYY by older versions', () => {
        const today = new Date();
        const year = today.getFullYear() - 40;
        // 1 January has always passed by today, so the age is the full difference.
        expect(calculateAge(`01.01.${year}`)).toBe(40);
    });

    it('returns 0 for a birthday it cannot read', () => {
        expect(calculateAge('someday')).toBe(0);
    });

    it('returns age minus 1 if birthday has not occurred this year', () => {
        const today = new Date();
        const birthday = new Date(today.getFullYear() - 25, today.getMonth() + 1, 15);
        expect(calculateAge(birthday.toISOString())).toBe(24);
    });

    it('reads a bare calendar date as a local day', () => {
        const today = new Date();
        const birthday = toLocalISODate(new Date(today.getFullYear() - 40, today.getMonth(), today.getDate()));
        expect(calculateAge(birthday)).toBe(40);
    });

    it('returns 0 for null birthday', () => {
        expect(calculateAge(null)).toBe(0);
    });

    it('returns 0 for undefined birthday', () => {
        expect(calculateAge(undefined)).toBe(0);
    });
});

// --- calculateMacros ---
describe('calculateMacros', () => {
    it('takes protein and fat from the body weight, more protein in a cut', () => {
        expect(calculateMacros(3000, 80, 'bulk')).toMatchObject({ protein: 144, fat: 80 });
        expect(calculateMacros(3000, 80, 'maintenance')).toMatchObject({ protein: 160, fat: 80 });
        expect(calculateMacros(2200, 80, 'cut')).toMatchObject({ protein: 176, fat: 80 });
    });

    it('asks at least the recommended minimum of carbs when the calories leave room for it', () => {
        // 3000 − 160·4 − 80·9 = 1640 kcal left, 410 g: the minimum is what a plan must reach.
        expect(calculateMacros(3000, 80, 'bulk').carbs).toBe(130);
    });

    it('takes the protein per kg the user set (#323)', () => {
        expect(calculateMacros(3000, 80, 'bulk', null, 1.6).protein).toBe(128);
    });

    it('takes protein and fat from the fat-free mass when the body fat is known (#319, #323)', () => {
        // 80 kg at 25 % body fat: 60 kg fat-free mass, which at 15 % body fat would weigh 70.6 kg.
        expect(calculateMacros(3000, 80, 'bulk', 25)).toMatchObject({ protein: 127, fat: 60, carbs: 130 });
        expect(calculateMacros(2200, 80, 'cut', 25)).toMatchObject({ protein: 155, fat: 60 });
        // At the reference body fat it is the same as per kg of body weight.
        expect(calculateMacros(2200, 80, 'cut', 15).protein).toBe(calculateMacros(2200, 80, 'cut').protein);
    });

    it('asks only the carbs the calories leave, when that is less than the minimum', () => {
        // 1600 − 176·4 − 80·9 = 176 kcal left: 44 g.
        expect(calculateMacros(1600, 80, 'cut').carbs).toBe(44);
        expect(calculateMacros(1200, 120, 'cut').carbs).toBe(0);
    });
});

// --- normalizeGoalPhase ---
describe('normalizeGoalPhase', () => {
    it('returns "maintenance" for "maintain"', () => {
        expect(normalizeGoalPhase('maintain')).toBe('maintenance');
    });

    it('passes through "bulk"', () => {
        expect(normalizeGoalPhase('bulk')).toBe('bulk');
    });

    it('passes through "cut"', () => {
        expect(normalizeGoalPhase('cut')).toBe('cut');
    });

    it('passes through "maintenance"', () => {
        expect(normalizeGoalPhase('maintenance')).toBe('maintenance');
    });

    it('returns default for unknown input', () => {
        expect(normalizeGoalPhase('foobar')).toBe(DEFAULT_GOAL_PHASE);
    });

    it('returns default for undefined', () => {
        expect(normalizeGoalPhase(undefined)).toBe(DEFAULT_GOAL_PHASE);
    });
});

// --- normalizePhasePercents ---
describe('normalizePhasePercents', () => {
    it('returns defaults when input is null', () => {
        const result = normalizePhasePercents(null);
        expect(result.bulk).toBe(DEFAULT_PHASE_PERCENTS.bulk);
        expect(result.cut).toBe(DEFAULT_PHASE_PERCENTS.cut);
        expect(result.maintenance).toBe(DEFAULT_PHASE_PERCENTS.maintenance);
    });

    it('clamps bulk to [0, 50]', () => {
        expect(normalizePhasePercents({ bulk: -10 }).bulk).toBe(0);
        expect(normalizePhasePercents({ bulk: 60 }).bulk).toBe(50);
    });

    it('clamps cut to [-50, 0]', () => {
        expect(normalizePhasePercents({ cut: -60 }).cut).toBe(-50);
        expect(normalizePhasePercents({ cut: 10 }).cut).toBe(0);
    });

    it('maintenance is always the default constant', () => {
        expect(normalizePhasePercents({ maintenance: 99 }).maintenance).toBe(DEFAULT_PHASE_PERCENTS.maintenance);
    });
});

// --- normalizeRangeLimiters ---
describe('normalizeRangeLimiters', () => {
    it('returns defaults when input is null', () => {
        const result = normalizeRangeLimiters(null);
        expect(result).toEqual(DEFAULT_RANGE_LIMITERS);
    });

    it('clamps negative values to 0', () => {
        const result = normalizeRangeLimiters({ bulk: -5, cut: -10, maintenance: -1 });
        expect(result.bulk).toBe(0);
        expect(result.cut).toBe(0);
        expect(result.maintenance).toBe(0);
    });

    it('passes through valid positive values', () => {
        const result = normalizeRangeLimiters({ bulk: 50, cut: 80, maintenance: 100 });
        expect(result.bulk).toBe(50);
        expect(result.cut).toBe(80);
        expect(result.maintenance).toBe(100);
    });

    it('returns defaults for non-numeric input', () => {
        // Note: Number(null) = 0 which IS finite, so cut becomes max(0, 0) = 0
        const result = normalizeRangeLimiters({ bulk: 'abc', cut: null, maintenance: undefined });
        expect(result.bulk).toBe(DEFAULT_RANGE_LIMITERS.bulk);
        expect(result.cut).toBe(0); // null -> Number(null)=0 -> max(0,0)=0
        expect(result.maintenance).toBe(DEFAULT_RANGE_LIMITERS.maintenance);
    });
});

describe('normalizeProteinPerKg', () => {
    it('keeps a stored value to one decimal within the allowed range, and defaults the rest (#323)', () => {
        expect(normalizeProteinPerKg({ bulk: 1.64, cut: 9, maintenance: 'x' })).toEqual({ bulk: 1.6, cut: 3.5, maintenance: 2 });
        expect(normalizeProteinPerKg(null)).toEqual({ bulk: 1.8, maintenance: 2, cut: 2.2 });
    });
});
