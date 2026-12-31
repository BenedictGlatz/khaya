// The files of one tree. Each tree is a part of the app of its own that is fetched when it is first
// opened, so neither the start of the app nor the other two trees pay for it.
import { Asset } from 'expo-asset';
import type { TreeSeed } from '@core/tree';
import type { LayerName, StagePictures, TreeData } from './treeData.types';

/** One tree's shapes, and where its pictures are. */
export interface LoadedTree {
    data: TreeData;
    pictures: Record<number, StagePictures>;
}

const FILES: Record<TreeSeed, () => Promise<LoadedTree>> = {
    moon: () => import('./moonTree.generated'),
    curl: () => import('./curlTree.generated'),
    lantern: () => import('./lanternTree.generated'),
};

/**
 * Loads a tree.
 * @param seed - Which one
 * @returns Its files; fails without a connection when it was never opened before
 */
export const loadTree = (seed: TreeSeed): Promise<LoadedTree> => FILES[seed]();

/**
 * The address of a bundled picture.
 * @param tree - The tree
 * @param stage - The stage's number
 * @param layer - The layer
 * @returns The address; undefined where the stage has no such picture
 */
export const pictureUrl = ({ pictures }: LoadedTree, stage: number, layer: LayerName): string | undefined => {
    const picture = (pictures[stage] as Partial<Record<LayerName, number>> | undefined)?.[layer];
    return picture === undefined ? undefined : Asset.fromModule(picture).uri;
};
