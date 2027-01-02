// The points of a day, worked out from the cards and kept for the tree (#564, ADR 0086).
import { AppState } from 'react-native';
import { MAKE_UP_DAYS } from '@core/constants/dayScore';
import { createLogger } from '@core/logger';
import { dayScore, storedPartsOf } from '@core/score';
import type { DayScore, DayScoreInput } from '@core/score';
import {
    getDayNutrition, getMealPlanForDate, keepDayTargets, loadActiveSplitId, loadAllDailyData, loadAllDishes, loadAllIngredients, loadBedtime, loadBodyWeight, loadDayTargets,
    loadHomeCards, loadSaunaWeekdays, loadStepsGoal, loadTrainingSplits, loadTreeRecords, loadUserProfile, loadWaterGoal, loadWorkouts, onDayChange, recordPlanVersion, saveDayParts, saveMissedPoints,
    savePointsOfDay, saveSmokeFreeBonus,
} from '@core/storage';
import type { ISODate } from '@core/storage/types';
import type { DayTargets } from '@core/calculations';
import { activeSplitOf } from '@core/training';
import { SMOKE_FREE_BONUS_ID, firstPlanting, smokeFreeBonus } from '@core/tree';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { waterGoalForDay } from '@core/utils/water';
import { scoreInput } from './scoreInput';
import type { ScoreSources } from './scoreInput';

const logger = createLogger('dayPoints');
// Several changes in a row, such as a few glasses, are worked out once.
const WAIT_MS = 400;

const loadSources = async (today: ISODate): Promise<ScoreSources> => {
    const [profile, days, cards, stepsGoal, bedtime, splits, activeId, workouts, dishes, ingredients, ownWaterGoal, weight, saunaWeekdays] = await Promise.all([
        loadUserProfile(), loadAllDailyData(), loadHomeCards(), loadStepsGoal(), loadBedtime(),
        loadTrainingSplits(), loadActiveSplitId(), loadWorkouts(), loadAllDishes(), loadAllIngredients(),
        loadWaterGoal(), loadBodyWeight(), loadSaunaWeekdays(),
    ]);
    const planHistory = await recordPlanVersion(activeSplitOf(splits, activeId), today);
    return { profile, days, cards, stepsGoal, waterGoal: waterGoalForDay(ownWaterGoal, weight), saunaWeekdays, bedtime, planHistory, workouts, dishes, ingredients };
};

/** A day's score with what it was worked out from, so that it can be explained. */
export interface ExplainedScore {
    input: DayScoreInput;
    score: DayScore;
}

const scoreOf = async (date: ISODate, sources: ScoreSources, targets: DayTargets): Promise<ExplainedScore> => {
    const [{ planned, consumed }, plan] = await Promise.all([getDayNutrition(date), getMealPlanForDate(date)]);
    const input = scoreInput(date, sources, { targets, plan, planned, consumed });
    return { input, score: dayScore(input) };
};

/**
 * The score of today in full, for the pyramid that explains it (#623). Unlike {@link refreshDayPoints} it keeps no points.
 * @param now - The moment
 * @returns The score, or null without targets to judge the food by
 */
export const readTodaysScore = async (now: Date): Promise<ExplainedScore | null> => {
    const today = toLocalISODate(now);
    const [sources, targets] = await Promise.all([loadSources(today), loadDayTargets()]);
    const dayTargets = targets[today];
    return dayTargets ? scoreOf(today, sources, dayTargets) : null;
};

/**
 * Works out the points of today and of the two days before, for a training made up or a night entered later, and keeps them.
 * Older days stay as they are, so that another goal or card never changes the past. Nothing is kept from before the seed was
 * planted.
 * @param now - The moment
 * @returns The scores of these days; none without a planted seed, and not that of a day without targets to judge the food by
 */
export const refreshDayPoints = async (now: Date): Promise<Partial<Record<ISODate, DayScore>>> => {
    const treeRecords = await loadTreeRecords();
    const planting = firstPlanting(treeRecords?.plantings ?? {});
    if (!planting) return {};
    const plantedOn = toLocalISODate(new Date(planting.plantedAt));
    const today = toLocalISODate(now);
    await keepDayTargets();
    const [sources, targets] = await Promise.all([loadSources(today), loadDayTargets()]);

    const scores: Partial<Record<ISODate, DayScore>> = {};
    for (let back = MAKE_UP_DAYS; back >= 0; back--) {
        const date = toLocalISODate(addDays(fromLocalISODate(today), -back));
        const dayTargets = targets[date];
        if (date < plantedOn || !dayTargets) continue;
        const { input, score } = await scoreOf(date, sources, dayTargets);
        await savePointsOfDay(date, score.total);
        const missedPoints = input.hasSmoked ? score.earned : null;
        if ((sources.days[date]?.missedPoints ?? null) !== missedPoints) await saveMissedPoints(date, missedPoints);
        const parts = storedPartsOf(score);
        // Compared as text: a new save for the same numbers would start the next round.
        if (JSON.stringify(sources.days[date]?.scoreParts) !== JSON.stringify(parts)) await saveDayParts(date, parts);
        scores[date] = score;
    }
    if (treeRecords?.points[SMOKE_FREE_BONUS_ID] === undefined) {
        const bonus = smokeFreeBonus(sources.days, today);
        if (bonus !== null) await saveSmokeFreeBonus(bonus);
    }
    return scores;
};

/**
 * Keeps the points up to date while the app is open: at the start, after each change of a day and when the app comes back.
 * @returns Stops it
 */
export const startDayPoints = (): (() => void) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let running: Promise<unknown> = Promise.resolve();
    const refreshSoon = (): void => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            // One after the other: an older answer must not be kept last.
            running = running.then(() => refreshDayPoints(new Date())).catch((error: unknown) => logger.error('Working out the points failed:', error));
        }, WAIT_MS);
    };
    refreshSoon();
    const stopListening = onDayChange(refreshSoon);
    const appState = AppState.addEventListener('change', state => { if (state === 'active') refreshSoon(); });
    return () => {
        clearTimeout(timer);
        stopListening();
        appState.remove();
    };
};
