// The height each device last showed. When the tree grew elsewhere meanwhile, this device lets it grow from there, so
// that a new stage is never just there (ADR 0080). It is the device's own and neither synced nor in a backup.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Tree } from '@core/tree';
import { createLogger } from '@core/logger';

const logger = createLogger('shownHeight');
const SHOWN_KEY = '@app_tree_shown';

interface Shown {
    /** Which planting it was: another tree begins anew. */
    planting: string;
    heightCm: number;
}

const planted = ({ planting }: Tree): string => (planting ? `${planting.id}_${planting.plantedAt}` : '');

/**
 * The height the user has seen on this device.
 * @param tree - The tree as it stands
 * @returns The height last shown. A device that has not shown this tree yet takes it as it is: it was seen elsewhere
 */
export const loadShownHeight = async (tree: Tree): Promise<number> => {
    try {
        const text = await AsyncStorage.getItem(SHOWN_KEY);
        const shown = text ? (JSON.parse(text) as Partial<Shown>) : null;
        if (shown?.planting !== planted(tree) || typeof shown.heightCm !== 'number') return tree.heightCm;
        return Math.min(shown.heightCm, tree.heightCm);
    } catch (error) {
        logger.warn('The height last shown cannot be read:', error);
        return tree.heightCm;
    }
};

/**
 * Notes the height the user has now seen.
 * @param tree - The tree
 * @param heightCm - The height on the screen
 */
export const saveShownHeight = async (tree: Tree, heightCm: number): Promise<void> => {
    try {
        await AsyncStorage.setItem(SHOWN_KEY, JSON.stringify({ planting: planted(tree), heightCm } satisfies Shown));
    } catch (error) {
        logger.warn('The height shown cannot be kept:', error);
    }
};
