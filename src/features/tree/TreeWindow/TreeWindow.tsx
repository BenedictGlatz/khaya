import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { createLogger } from '@core/logger';
import { stageAt } from '@core/tree';
import type { TreeSeed } from '@core/tree';
import { loadTree } from '../data/loadTree';
import type { LoadedTree } from '../data/loadTree';
import type { StageData } from '../data/treeData.types';
import { placeStage } from '../engine/layout';
import type { SceneFrame } from '../engine/layout';
import { SCENE_COLORS } from '../engine/palette';
import StagePicture from '../TreeScene/StagePicture';

const logger = createLogger('TreeWindow');
// The scene keeps room for texts at the top and the bottom. The window leaves most of both out.
const ABOVE = 78;
const BELOW = 20;
// In the last stages the ground is narrower than a low window. The scene then gets higher, and with it larger, until it fills it.
const STEP = 12;
const MOST_EXTRA = 400;
const EXTRA_ABOVE = 0.55;
const AT_ITS_SIZE = new Animated.Value(1);

const extraHeight = (data: StageData | undefined, frame: SceneFrame): number => {
    const land = data?.boxes.land;
    if (!data || !land) return 0;
    for (let extra = 0; extra <= MOST_EXTRA; extra += STEP) {
        const { scale, x } = placeStage(data, { ...frame, height: frame.height + extra });
        const left = x + land[0] * scale;
        if (left <= 0 && left + land[2] * scale >= frame.width) return extra;
    }
    return 0;
};

/** Props of {@link TreeWindow}. */
export interface TreeWindowProps {
    seed: TreeSeed;
    heightCm: number;
    width: number;
    height: number;
}

/**
 * The tree as it stands, as a still picture that fills a low window: the same drawing as on its page, without the water and the
 * growing. Its files are loaded when it is first shown; until then, and without a connection, the window has the colour of the air.
 * @param props - Component props, see {@link TreeWindowProps}
 * @returns The picture
 */
const TreeWindow = ({ seed, heightCm, width, height }: TreeWindowProps): ReactElement => {
    const [loaded, setLoaded] = useState<{ seed: TreeSeed; tree: LoadedTree } | null>(null);
    useEffect(() => {
        let isMounted = true;
        loadTree(seed)
            .then(tree => { if (isMounted) setLoaded({ seed, tree }); })
            .catch((error: unknown) => logger.warn('The picture of the tree could not be loaded:', error));
        return () => { isMounted = false; };
    }, [seed]);
    const tree = loaded?.seed === seed ? loaded.tree : null;
    const lowFrame = { width, height: height + ABOVE + BELOW, headerTop: 0 };
    const extra = extraHeight(tree?.data.stages[stageAt(heightCm)], lowFrame);
    const frame = { ...lowFrame, height: lowFrame.height + extra };
    const { air, ground } = SCENE_COLORS[seed];
    return (
        <View style={[styles.window, { width, height, backgroundColor: air }]} pointerEvents="none">
            <View style={[styles.ground, { backgroundColor: ground }]} />
            {tree ? (
                <View style={[styles.scene, { top: -ABOVE - extra * EXTRA_ABOVE, height: frame.height }]}>
                    <StagePicture tree={tree} heightCm={heightCm} frame={frame} growth={AT_ITS_SIZE} />
                </View>
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    window: { overflow: 'hidden' },
    // Under the picture, which ends above the lower edge in some stages.
    ground: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '25%' },
    scene: { position: 'absolute', left: 0, right: 0 },
});

export default TreeWindow;
