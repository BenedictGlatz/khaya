import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import type { IntroState } from './introSteps';

const logger = createLogger('PlanIntro');

// Kept on the device alone, as `training_tree_day`: it only says what was shown here.
const INTRO_KEY = 'training_plan_intro';

/**
 * How far the introduction to the training plan is.
 * @returns The state, `over` until it is looked up, and what moves it on
 */
export const usePlanIntro = (): { state: IntroState; begin: () => void; finish: () => void } => {
    const [state, setState] = useState<IntroState>('over');
    useEffect(() => {
        let isGone = false;
        AsyncStorage.getItem(INTRO_KEY)
            .then(stored => {
                if (!isGone) setState(stored === 'begun' || stored === 'over' ? stored : 'new');
            })
            // Rather no introduction than one that comes every time.
            .catch((error: unknown) => logger.warn('How far the introduction is could not be read:', error));
        return () => { isGone = true; };
    }, []);
    const move = useCallback((to: IntroState): void => {
        setState(to);
        AsyncStorage.setItem(INTRO_KEY, to).catch((error: unknown) => logger.warn('How far the introduction is could not be stored:', error));
    }, []);
    return { state, begin: useCallback(() => move('begun'), [move]), finish: useCallback(() => move('over'), [move]) };
};
