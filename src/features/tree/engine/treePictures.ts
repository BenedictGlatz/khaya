// The pictures of one tree, loaded ahead, so that a new stage never pops in.
import type { DrawingLayer, LayerName, TreeData } from '../data/treeData.types';

/** Finds the address of a picture; undefined where the stage has no such layer. */
export type PictureUrl = (stage: number, layer: LayerName) => string | undefined;

/** The pictures of one tree. */
export interface TreePictures {
    urlOf: PictureUrl;
    /** Loads and decodes the pictures of one stage; asking again costs nothing. */
    prepare: (stage: number) => Promise<void>;
    /** Loads all files of the tree one after the other, so that they are there offline later on. */
    keepAll: () => Promise<void>;
}

// The trees whose files were all fetched since the app opened: the scene on Start is built anew after every sync.
const keptTrees = new Set<TreeData>();

const DRAWINGS: readonly string[] = ['sky', 'halo', 'moon'] satisfies DrawingLayer[];

/**
 * Sets up the pictures of a tree.
 * @param data - The tree's data, which holds the small drawings
 * @param fileUrl - Finds the address of a bundled picture
 * @returns The pictures
 */
export const createPictures = (data: TreeData, fileUrl: PictureUrl): TreePictures => {
    const prepared = new Map<number, Promise<void>>();
    const drawingUrls = new Map<string, string>();
    const urlOf: PictureUrl = (stage, layer) => {
        if (!DRAWINGS.includes(layer)) return fileUrl(stage, layer);
        const drawing = data.stages[stage]?.drawings[layer as DrawingLayer];
        if (!drawing) return undefined;
        const key = `${stage}${layer}`;
        if (!drawingUrls.has(key)) drawingUrls.set(key, `data:image/svg+xml,${encodeURIComponent(drawing)}`);
        return drawingUrls.get(key);
    };
    const layersOf = (stage: number): LayerName[] => Object.keys(data.stages[stage]?.boxes ?? {}) as LayerName[];
    const load = async (stage: number): Promise<void> => {
        await Promise.all(layersOf(stage).map(async (layer) => {
            const url = urlOf(stage, layer);
            if (!url) return;
            const picture = new Image();
            picture.src = url;
            // A picture that does not load leaves its place empty; the tree still works.
            await picture.decode().catch(() => undefined);
        }));
    };
    const prepare = (stage: number): Promise<void> => {
        const running = prepared.get(stage) ?? load(stage);
        prepared.set(stage, running);
        return running;
    };
    const keepAll = async (): Promise<void> => {
        if (keptTrees.has(data)) return;
        for (const stage of Object.keys(data.stages)) {
            for (const layer of layersOf(Number(stage))) {
                const url = fileUrl(Number(stage), layer);
                // Without a connection the rest waits for the next visit.
                if (url && !(await fetch(url).then((response) => response.ok).catch(() => false))) return;
            }
        }
        keptTrees.add(data);
    };
    return { urlOf, prepare, keepAll };
};
