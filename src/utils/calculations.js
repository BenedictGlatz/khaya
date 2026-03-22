// Basal metabolic rate (Grundumsatz) and PAL-based energy demand calculations.
// Formulas follow the project specification.

export const calculateBMR = (weight, height, age, gender) => {
    if (!weight || !height || !age) return 0;

    // Harris-Benedict variant provided in requirements.
    const normalizedGender = gender === 'F' ? 'F' : 'M';
    const bmr = normalizedGender === 'M'
        ? 66.473 + (13.752 * weight) + (5.003 * height) - (6.755 * age)
        : 655.096 + (9.563 * weight) + (1.850 * height) - (4.676 * age);

    return Math.round(bmr);
};

// PAL values (ranges converted to mean values).
export const ACTIVITY_LEVELS = {
    sleep: 0.95,
    sitLie: 1.2,
    sit: 1.45,
    sitWalk: 1.65,
    walkStand: 1.85,
    stressful: 2.2,
};

export const DEFAULT_GOAL_PHASE = 'maintenance';
export const DEFAULT_PHASE_PERCENTS = {
    bulk: 10,
    cut: -15,
    maintenance: 3.5,
};
export const DEFAULT_RANGE_LIMITERS = {
    bulk: 100,
    cut: 100,
    maintenance: 100,
};

export const PHASE_PERCENT_MIN_BULK = 0;
export const PHASE_PERCENT_MAX_BULK = 50;
export const PHASE_PERCENT_MIN_CUT = -50;
export const PHASE_PERCENT_MAX_CUT = 0;
export const PHASE_PERCENT_MIN = -50;
export const PHASE_PERCENT_MAX = 50;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const normalizeGoalPhase = (goal) => {
    if (goal === 'maintain') return 'maintenance';
    if (goal === 'bulk' || goal === 'cut' || goal === 'maintenance') return goal;
    return DEFAULT_GOAL_PHASE;
};

export const normalizeRangeLimiters = (rangeLimiters) => {
    const safeInput = rangeLimiters || {};
    return {
        bulk: Math.max(0, Number.isFinite(Number(safeInput.bulk)) ? Number(safeInput.bulk) : DEFAULT_RANGE_LIMITERS.bulk),
        cut: Math.max(0, Number.isFinite(Number(safeInput.cut)) ? Number(safeInput.cut) : DEFAULT_RANGE_LIMITERS.cut),
        maintenance: Math.max(0, Number.isFinite(Number(safeInput.maintenance)) ? Number(safeInput.maintenance) : DEFAULT_RANGE_LIMITERS.maintenance),
    };
};

export const normalizePhasePercents = (phasePercents) => {
    const safeInput = phasePercents || {};
    return {
        bulk: clamp(
            Number.isFinite(Number(safeInput.bulk)) ? Number(safeInput.bulk) : DEFAULT_PHASE_PERCENTS.bulk,
            PHASE_PERCENT_MIN_BULK,
            PHASE_PERCENT_MAX_BULK,
        ),
        cut: clamp(
            Number.isFinite(Number(safeInput.cut)) ? Number(safeInput.cut) : DEFAULT_PHASE_PERCENTS.cut,
            PHASE_PERCENT_MIN_CUT,
            PHASE_PERCENT_MAX_CUT,
        ),
        maintenance: DEFAULT_PHASE_PERCENTS.maintenance,
    };
};

export const normalizeProfileSettings = (settings) => {
    const safeSettings = settings || {};
    return {
        ...safeSettings,
        goalPhase: normalizeGoalPhase(safeSettings.goalPhase),
        phasePercents: normalizePhasePercents(safeSettings.phasePercents),
        rangeLimiters: normalizeRangeLimiters(safeSettings.rangeLimiters),
    };
};

// Calculate daily energy demand based on PAL weighting.
export const calculateTDEE = (bmr, activities) => {
    if (!bmr || bmr <= 0) return 0;

    const {
        sleep = 8,
        sitLie = 0,
        sit = 9,
        sitWalk = 3,
        walkStand = 2,
        stressful = 2,
    } = activities || {};

    const totalHours = sleep + sitLie + sit + sitWalk + walkStand + stressful;
    if (Math.abs(totalHours - 24) > 0.001) return 0;

    const pal = (
        (sleep * ACTIVITY_LEVELS.sleep) +
        (sitLie * ACTIVITY_LEVELS.sitLie) +
        (sit * ACTIVITY_LEVELS.sit) +
        (sitWalk * ACTIVITY_LEVELS.sitWalk) +
        (walkStand * ACTIVITY_LEVELS.walkStand) +
        (stressful * ACTIVITY_LEVELS.stressful)
    ) / 24;

    return Math.round(bmr * pal);
};

// Calculate target calories based on goal
export const calculateTargetCalories = (tdee, goal = DEFAULT_GOAL_PHASE, adjustment = 0, phasePercents) => {
    const normalizedGoal = normalizeGoalPhase(goal);
    const normalizedPercents = normalizePhasePercents(phasePercents);
    const phasePercent = normalizedPercents[normalizedGoal];
    const baseTarget = tdee * (1 + (phasePercent / 100));
    const target = baseTarget + (Number(adjustment) || 0);

    return Math.max(1200, Math.round(target));
};

// Calculate age from birthday
export const calculateAge = (birthday) => {
    if (!birthday) return 0;

    const birthDate = new Date(birthday);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }

    return age;
};

// Calculate default macros (simplified)
export const calculateMacros = (targetCalories) => {
    // Default macro split: 30% protein, 45% carbs, 25% fat
    return {
        protein: Math.round((targetCalories * 0.30) / 4), // 4 cal per gram
        carbs: Math.round((targetCalories * 0.45) / 4),   // 4 cal per gram
        fat: Math.round((targetCalories * 0.25) / 9),     // 9 cal per gram
    };
};

export default {
    calculateBMR,
    calculateTDEE,
    calculateTargetCalories,
    normalizeGoalPhase,
    normalizePhasePercents,
    normalizeProfileSettings,
    calculateAge,
    calculateMacros,
    ACTIVITY_LEVELS,
    DEFAULT_GOAL_PHASE,
    DEFAULT_PHASE_PERCENTS,
    PHASE_PERCENT_MIN,
    PHASE_PERCENT_MAX,
    PHASE_PERCENT_MIN_BULK,
    PHASE_PERCENT_MAX_BULK,
    PHASE_PERCENT_MIN_CUT,
    PHASE_PERCENT_MAX_CUT,
};
