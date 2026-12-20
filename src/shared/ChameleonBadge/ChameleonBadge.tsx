import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G } from 'react-native-svg';
import Chameleon, { CHAMELEON_CENTER, CHAMELEON_VIEW } from '@shared/Chameleon';
import type { ChameleonPose } from '@shared/Chameleon';

// How much of the round wash the chameleon spans, as in the design.
const CHAMELEON_SHARE = 0.85;
// Moves the drawing so its middle, not its box's, is the middle of the wash.
const toTenth = (value: number): number => Math.round(value * 10) / 10;
const CENTERING = `translate(${toTenth(CHAMELEON_VIEW.width / 2 - CHAMELEON_CENTER.x)} ${toTenth(CHAMELEON_VIEW.height / 2 - CHAMELEON_CENTER.y)})`;

/** Props of {@link ChameleonBadge}. */
export interface ChameleonBadgeProps {
    /** Diameter of the round wash, in points. */
    size: number;
    pose: ChameleonPose;
    /** The chameleon's colour: the accent. */
    color: string;
    /** The wash behind it: the soft accent. */
    washColor: string;
    testID?: string;
}

/**
 * The chameleon on a round wash of the accent (#243): big on the welcome and
 * loading screens, smaller on an empty page. It takes its colours as props,
 * since the loading screen draws it before the theme is read.
 * @param props - Component props, see {@link ChameleonBadgeProps}
 * @returns The badge
 */
const ChameleonBadge = ({ size, pose, color, washColor, testID }: ChameleonBadgeProps): ReactElement => {
    const width = size * CHAMELEON_SHARE;
    const height = CHAMELEON_VIEW.height * (width / CHAMELEON_VIEW.width);
    return (
        <View style={[styles.wash, { width: size, height: size, borderRadius: size / 2, backgroundColor: washColor }]} testID={testID}>
            <Svg width={width} height={height} viewBox={`0 0 ${CHAMELEON_VIEW.width} ${CHAMELEON_VIEW.height}`}>
                <G transform={CENTERING}>
                    <Chameleon color={color} pose={pose} />
                </G>
            </Svg>
        </View>
    );
};

const styles = StyleSheet.create({
    wash: {
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default ChameleonBadge;
