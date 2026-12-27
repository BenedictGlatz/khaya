import React, { memo } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { CHAMELEON_SCENES, ChameleonShapes } from '@shared/Chameleon';
import { useTheme } from '@theme/ThemeContext';
import { mixColors } from '@theme/colorMix';
import { doneColors } from './doneColors';
import { sceneFrame } from './doneMotion';
import { CONFETTI, confettiFrame } from './leafConfetti';

// Without the shade and the sparkles it has on the empty pages.
const CHAMELEON = CHAMELEON_SCENES.happy.slice(1, -2);
// The middle of its feet in the scene, and where they stand below the middle of the screen.
const FEET = { x: 90, y: 137 } as const;
const GROUND = 74;
const CHAMELEON_SCALE = 1.9;
const SHADE = { x: 4, y: 2, rx: 74, ry: 7 } as const;

// All around from behind the chameleon, a ray and a gap in turn.
const RAYS = 12;
const RAY_LENGTH = 1200;
const RAYS_ABOVE_MIDDLE = 37;
const RAY_PATH = Array.from({ length: RAYS }, (_, index) => {
    const at = (angle: number): string => `${(Math.cos(angle) * RAY_LENGTH).toFixed(1)} ${(Math.sin(angle) * RAY_LENGTH).toFixed(1)}`;
    const start = (2 * Math.PI * index) / RAYS;
    return `M0 0L${at(start)}L${at(start + Math.PI / RAYS)}Z`;
}).join('');

// A leaf of 24 points with its lower half in the shade, like those of the tree.
const LEAF = 'M0 0C.7 -6.8 12 -9.8 24 0C13.4 9.100 2.400 7.800 0 0Z';
const LEAF_SHADE = 'M0 0C7.200 -.7 16.800 -.7 24 0C13.4 9.100 2.400 7.800 0 0Z';
const DOT_RADIUS = 5.5;
const LEAF_SHADE_COLOR = '#14210f';
const LEAF_SHADE_SHARE = 0.22;

const Piece = memo(({ isDot, color }: { isDot: boolean; color: string }): ReactElement => (isDot ? <Circle r={DOT_RADIUS} fill={color} /> : (
    <G>
        <Path d={LEAF} fill={color} />
        <Path d={LEAF_SHADE} fill={mixColors(color, LEAF_SHADE_COLOR, LEAF_SHADE_SHARE)} />
    </G>
)));
Piece.displayName = 'ConfettiPiece';

/** Props of {@link DonePicture}. */
export interface DonePictureProps {
    /** The size of the screen. */
    width: number;
    height: number;
    /** Milliseconds since "Done!" began. */
    ms: number;
    /** How much of the rays is left, 0 to 1. */
    raysLeft: number;
}

/**
 * The picture of "Done!": the chameleon leaping for joy in front of turning rays, with leaves flying all around.
 * @param props - Component props, see {@link DonePictureProps}
 * @returns The picture, as large as the screen
 */
const DonePicture = ({ width, height, ms, raysLeft }: DonePictureProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { leap, shade, rays } = sceneFrame(ms);
    const paint = doneColors(colors, isDarkMode);
    return (
        <Svg width={width} height={height} viewBox={`${-width / 2} ${-height / 2} ${width} ${height}`} style={StyleSheet.absoluteFill} pointerEvents="none">
            <G transform={`translate(0 ${-RAYS_ABOVE_MIDDLE}) rotate(${rays.turn.toFixed(2)})`} opacity={rays.opacity * raysLeft}>
                <Path d={RAY_PATH} fill={paint.ray} fillOpacity={paint.rayOpacity} />
            </G>
            {CONFETTI.map((piece, index) => {
                const frame = confettiFrame(piece, ms, height / 2 + RAYS_ABOVE_MIDDLE);
                if (!frame) return null;
                return (
                    <G key={index} transform={`translate(${frame.x.toFixed(1)} ${(frame.y - RAYS_ABOVE_MIDDLE).toFixed(1)}) rotate(${frame.turn.toFixed(1)}) scale(${frame.scale.toFixed(3)})`}>
                        <Piece isDot={piece.isDot} color={paint.leaves[piece.color % paint.leaves.length] ?? colors.primary} />
                    </G>
                );
            })}
            <Ellipse cx={SHADE.x} cy={GROUND + SHADE.y} rx={SHADE.rx * shade.scale} ry={SHADE.ry * shade.scale} fill={paint.shade} opacity={shade.opacity} />
            <G
                transform={`translate(0 ${(GROUND - leap.lift).toFixed(1)}) scale(${(CHAMELEON_SCALE * leap.scaleX).toFixed(3)} ${(CHAMELEON_SCALE * leap.scaleY).toFixed(3)}) translate(${-FEET.x} ${-FEET.y})`}
                opacity={leap.opacity}
            >
                <ChameleonShapes shapes={CHAMELEON} color={colors.primary} />
            </G>
        </Svg>
    );
};

export default DonePicture;
