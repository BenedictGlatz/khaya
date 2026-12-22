import React from 'react';
import type { ReactElement } from 'react';
import Svg from 'react-native-svg';
import { CHAMELEON_FRONT, CHAMELEON_FRONT_VIEW } from './chameleonArt';
import ChameleonShapes from './ChameleonShapes';

const SHAPES = [...CHAMELEON_FRONT.body, ...CHAMELEON_FRONT.watching];
const VIEW_BOX = `${CHAMELEON_FRONT_VIEW.x} ${CHAMELEON_FRONT_VIEW.y} ${CHAMELEON_FRONT_VIEW.width} ${CHAMELEON_FRONT_VIEW.height}`;

/** Props of {@link ChameleonAvatar}. */
export interface ChameleonAvatarProps {
    /** How wide the figure is drawn, in points; its height follows. */
    width: number;
    /** The skin colour, as #RRGGBB: the accent. */
    color: string;
}

/**
 * The chameleon seen from the front, body and all, for the round avatar of the profile and the goals.
 * @param props - Component props, see {@link ChameleonAvatarProps}
 * @returns The figure
 */
const ChameleonAvatar = ({ width, color }: ChameleonAvatarProps): ReactElement => (
    <Svg width={width} height={(width * CHAMELEON_FRONT_VIEW.height) / CHAMELEON_FRONT_VIEW.width} viewBox={VIEW_BOX} testID="chameleon-avatar">
        <ChameleonShapes shapes={SHAPES} color={color} />
    </Svg>
);

export default ChameleonAvatar;
