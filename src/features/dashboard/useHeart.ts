import { useCallback, useState } from 'react';
import { importHealthHeart } from '@core/healthImport';
import { createLogger } from '@core/logger';
import { trainingRegularity } from '@core/score';
import type { TrainingRegularity } from '@core/score';
import { loadActiveSplitId, loadHeartDays, loadIllDays, loadTrainingSplits, loadWorkouts, recordPlanVersion, saveRestingPulse } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import { activeSplitOf } from '@core/training';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { HEART_DAYS, heartSummary } from '@core/utils/heart';
import type { HeartDay, HeartSummary } from '@core/utils/heart';
import { useAppResume } from '@shared/useAppResume';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';

const logger = createLogger('useHeart');

/** What {@link useHeart} hands the heart card and its tile. */
export interface HeartState {
    summary: HeartSummary;
    /** How the training plan was kept over the last four weeks; null without enough planned trainings. */
    regularity: TrainingRegularity | null;
    /** The pulse the user counted today; null without one. */
    restingToday: number | null;
    /** Notes the pulse counted today, or takes it away with null. */
    saveResting: (pulse: number | null) => void;
}

/**
 * The pulse and the cardio fitness of the last weeks, for Start's heart card (#556), with how regularly was trained. What is on
 * the device shows at once, and again when Apple Health sent more.
 * @param today - Today, as 'YYYY-MM-DD'
 * @returns How the heart is doing
 */
export const useHeart = (today: ISODate): HeartState => {
    const [days, setDays] = useState<Partial<Record<ISODate, HeartDay>>>({});
    const [regularity, setRegularity] = useState<TrainingRegularity | null>(null);

    const load = useCallback(() => {
        let isWanted = true;
        const dates = Array.from({ length: HEART_DAYS }, (_unused, back) => toLocalISODate(addDays(fromLocalISODate(today), -back)));
        const show = async (): Promise<void> => {
            const storedDays = await loadHeartDays(dates);
            if (isWanted) setDays(storedDays);
        };
        const showTraining = async (): Promise<void> => {
            const [splits, activeId, workouts, illDays] = await Promise.all([loadTrainingSplits(), loadActiveSplitId(), loadWorkouts(), loadIllDays()]);
            const planHistory = await recordPlanVersion(activeSplitOf(splits, activeId), today);
            if (isWanted) setRegularity(trainingRegularity(today, { planHistory, workouts, illDays }));
        };
        const showAll = async (): Promise<void> => {
            await Promise.all([show(), showTraining()]);
            // Web only; does nothing offline.
            if (await importHealthHeart() > 0) await show();
        };
        showAll().catch((error: unknown) => logger.error('Loading the heart failed:', error));
        return () => { isWanted = false; };
    }, [today]);
    useLoadWhenShown(load);
    // Back in the app, which does not show the screen anew: the Shortcut may have run meanwhile.
    useAppResume(load);

    return {
        summary: heartSummary(days, today),
        regularity,
        restingToday: days[today]?.restingPulse ?? null,
        saveResting: pulse => {
            setDays(before => ({ ...before, [today]: { sleepPulse: null, cardio: null, ...before[today], restingPulse: pulse } }));
            void saveRestingPulse(today, pulse);
        },
    };
};
