import React from 'react';
import type { ReactElement } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { Asset } from 'expo-asset';
import { SvgXml } from 'react-native-svg';
import type { DrawingLayer, LayerName } from '../data/treeData.types';
import type { LoadedTree } from '../data/loadTree';
import type { SceneFrame } from '../engine/layout';
import { liftOfStage, placeStage, sizeAtHeight, stageSizes } from '../engine/layout';
import { stageAt } from '@core/tree';

/** Props of {@link StagePicture}. */
export interface StagePictureProps {
    tree: LoadedTree;
    heightCm: number;
    frame: SceneFrame;
    /** The tree's size on its way to the one of its height, 1 being there. */
    growth: Animated.Value;
}

// From back to front. The rest of the world stands still; these belong to the tree and grow with it.
const LAYERS: readonly LayerName[] = ['sky', 'halo', 'moon', 'farCrowns', 'farTrees', 'land', 'tree', 'clouds', 'craft'];
const GROWING: readonly LayerName[] = ['sky', 'halo', 'moon', 'farCrowns', 'farTrees', 'tree'];

/**
 * A stage of the tree as a still picture, put together from its layers.
 * @param props - Component props, see {@link StagePictureProps}
 * @returns The picture, as large as the scene
 */
export default function StagePicture({ tree, heightCm, frame, growth }: StagePictureProps): ReactElement | null {
    const stage = stageAt(heightCm);
    const data = tree.data.stages[stage];
    if (!data) return null;
    const sizes = stageSizes(tree.data.stages, frame);
    const size = sizeAtHeight(heightCm, sizes);
    const placement = placeStage(data, frame);
    const { scale } = placement;
    const top = placement.y - liftOfStage(data, stage, scale, sizes);
    const footX = placement.x + data.foot[0] * scale;
    const footY = top + data.foot[1] * scale;

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {LAYERS.map((layer) => {
                const box = data.boxes[layer];
                const picture = (tree.pictures[stage] as Partial<Record<LayerName, number>> | undefined)?.[layer];
                const drawing = data.drawings[layer as DrawingLayer];
                if (!box || (!picture && !drawing)) return null;
                const isGrowing = GROWING.includes(layer);
                const share = isGrowing ? size : 1;
                // Every layer grows from the foot of the tree.
                const left = footX + (placement.x + box[0] * scale - footX) * share;
                const upper = footY + (top + box[1] * scale - footY) * share;
                const width = box[2] * scale * share;
                const place = { left, top: upper, width, transformOrigin: [footX - left, footY - upper, 0] };
                return (
                    <Animated.View key={layer} style={[styles.layer, place, isGrowing && { transform: [{ scale: growth }] }]}>
                        {drawing ? <SvgXml xml={drawing} width={width} height={width * heightPerWidth(drawing)} /> : null}
                        {picture ? <Image source={picture} style={{ width, height: width * pictureRatio(picture) }} /> : null}
                    </Animated.View>
                );
            })}
        </View>
    );
}

const heightPerWidth = (drawing: string): number => {
    const [, , width = 1, height = 1] = (/viewBox="([^"]+)"/.exec(drawing)?.[1] ?? '').split(' ').map(Number);
    return height / width;
};

const pictureRatio = (picture: number): number => {
    // Not Image.resolveAssetSource, which the web does not have.
    const { width, height } = Asset.fromModule(picture);
    return width && height ? height / width : 1;
};

const styles = StyleSheet.create({
    layer: { position: 'absolute' },
});
