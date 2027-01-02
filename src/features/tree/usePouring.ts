import { useCallback } from 'react';
import { messageAlert } from '@core/utils/confirmAlert';
import { useTranslations } from '@i18n/useTranslations';
import strings from './TreeScreen/TreeScreen.i18n';
import type { TreeData } from './useTree';

/** How a scene's taps are stored. */
export interface Pouring {
    /** Keeps the poured points, and says so when that failed. */
    pour: (points: number) => void;
    /** Says that something could not be kept. */
    warn: () => void;
}

/**
 * Keeps what is poured on a tree, the same on its page and on Start.
 * @param water - Pours points, see {@link TreeData}
 * @returns What a scene calls
 */
export const usePouring = (water: TreeData['water']): Pouring => {
    const { t } = useTranslations(strings);
    const warn = useCallback(() => messageAlert(t('common:error'), t('errorSave'), 'warning'), [t]);
    const pour = useCallback((points: number): void => {
        void water(points).then((isStored) => { if (!isStored) warn(); });
    }, [water, warn]);
    return { pour, warn };
};
