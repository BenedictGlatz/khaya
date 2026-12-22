import React from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import Svg from 'react-native-svg';
import { CHAMELEON_SCENES, CHAMELEON_SCENE_SIZE, ChameleonShapes } from '@shared/Chameleon';

/** The scenes the badge can show: walking (loading), happy (an empty list), sleeping (no presets), front (welcome). */
export type ChameleonScene = keyof typeof CHAMELEON_SCENES;

const VIEW_BOX = `0 0 ${CHAMELEON_SCENE_SIZE} ${CHAMELEON_SCENE_SIZE}`;

/** Props of {@link ChameleonBadge}. */
export interface ChameleonBadgeProps {
    /** Diameter of the round wash, in points. */
    size: number;
    scene: ChameleonScene;
    /** The chameleon's colour: the accent. */
    color: string;
    /** The wash behind it: the soft accent. */
    washColor: string;
    /** The colour of the marks around it (the Zs of its sleep): the theme's secondary text. */
    markColor?: string;
    testID?: string;
}

/**
 * The chameleon on a round wash of the accent: big on the welcome and loading screens, smaller on an
 * empty page. The scene's box is the wash itself, with the figure already centred in it. It takes its
 * colours as props, since the loading screen draws it before the theme is read.
 * @param props - Component props, see {@link ChameleonBadgeProps}
 * @returns The badge
 */
const ChameleonBadge = ({ size, scene, color, washColor, markColor, testID }: ChameleonBadgeProps): ReactElement => (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: washColor }} testID={testID}>
        <Svg width={size} height={size} viewBox={VIEW_BOX}>
            <ChameleonShapes shapes={CHAMELEON_SCENES[scene]} color={color} markColor={markColor} />
        </Svg>
    </View>
);

export default ChameleonBadge;
