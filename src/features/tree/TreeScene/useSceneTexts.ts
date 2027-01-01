import { useMemo } from 'react';
import type { TreeSeed } from '@core/tree';
import { formatMetres } from '@core/tree';
import { useTranslations } from '@i18n/useTranslations';
import type { SceneTexts } from '../engine/overlay';
import strings from './TreeScene.i18n';

const CM_PER_METRE = 100;

/**
 * The scene's texts in the app's language.
 * @param seed - The tree
 * @returns The texts; the same object until the language or the tree changes
 */
export const useSceneTexts = (seed: TreeSeed): SceneTexts => {
    const { t, language } = useTranslations(strings);
    return useMemo(() => {
        const tree = t(seed);
        const metres = (heightCm: number): string => formatMetres(heightCm, language);
        return {
            name: tree,
            heading: (stage) => t('heading', { tree, stage: t(stage) }),
            height: (heightCm) => t('metres', { metres: metres(heightCm) }),
            today: (grownCm) => t('today', { metres: metres(grownCm) }),
            growth: (grownCm) => (grownCm < CM_PER_METRE ? t('grownCm', { cm: grownCm }) : t('grownMetres', { metres: metres(grownCm) })),
            points: (count) => t('points', { count }),
            hint: t('hint'),
            tapLabel: (count) => (count ? t('waterTree', { tree, count }) : tree),
            stage: (stage) => t(stage),
            // The seed is where every tree begins, so nothing is said about reaching it.
            stageSentence: (stage) => (stage === 'seed' ? '' : t(`${stage}Reached`)),
            nowHigh: (heightCm) => t('nowHigh', { metres: metres(heightCm) }),
        };
    }, [t, language, seed]);
};
