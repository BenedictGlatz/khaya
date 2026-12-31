import { useCallback, useState } from 'react';
import { loadActiveSplitId, loadTrainingSplits } from '@core/storage';
import { activeSplitOf } from '@core/training';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';

/**
 * Whether a training plan is in use. Then the training card says if today is trained, and the activity card is only for
 * what was done on top (#500); without a plan the activity keeps the kind of day to choose (#565).
 * @returns True with a plan
 */
export const useHasTrainingPlan = (): boolean => {
    const [hasPlan, setHasPlan] = useState(false);
    useLoadWhenShown(useCallback(() => {
        void Promise.all([loadTrainingSplits(), loadActiveSplitId()]).then(([splits, activeId]) => setHasPlan(Boolean(activeSplitOf(splits, activeId))));
    }, []));
    return hasPlan;
};
