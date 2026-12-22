import React from 'react';
import type { ReactElement } from 'react';
import { G, Path } from 'react-native-svg';
import { CHAMELEON_ON_BRANCH, ChameleonShapes, chameleonTones, pathPoints } from '@shared/Chameleon';
import type { PathPoint } from '@shared/Chameleon';
import type { GoalPhase } from '@core/calculations';
import { NECK, bentOutline, idlePose, middleOf } from './chameleonIdle';
import type { IdleState } from './chameleonIdle';
import { HEART_PATH, petPose } from './chameleonPet';
import type { PetState } from './chameleonPet';

// From this much joy on its eyes are closed happily.
const HAPPY_FROM = 0.3;

/** Props of {@link PhaseChameleon}. */
export interface PhaseChameleonProps {
    phase: GoalPhase;
    /** Its skin: the accent. */
    color: string;
    /** The colour of the hearts. */
    heartColor: string;
    /** Whether the goal is reached: then it is happy anyway. */
    isDone: boolean;
    isBlinking: boolean;
    pet: PetState;
    /** What it does by itself, null while it stands still. */
    idle: IdleState | null;
}

// What has to be worked out of the drawing only once: the outline's points, and how far each pupil
// is from the middle of its eye.
const partsOf = (phase: GoalPhase): { outline: PathPoint[]; pupil: PathPoint } => {
    const { body, watching } = CHAMELEON_ON_BRANCH[phase];
    const white = middleOf(watching[0]?.d ?? '');
    const pupil = middleOf(watching[1]?.d ?? '');
    return { outline: pathPoints(body[body.length - 1]?.d ?? ''), pupil: { x: pupil.x - white.x, y: pupil.y - white.y } };
};
const PARTS: Record<GoalPhase, ReturnType<typeof partsOf>> = { bulk: partsOf('bulk'), maintenance: partsOf('maintenance'), cut: partsOf('cut') };

/**
 * The chameleon of the goal phase as an SVG group in its own units, feet on y = 0: blinking, looking
 * around and stretching now and then, and snuggling up with hearts while it is stroked.
 * @param props - Component props, see {@link PhaseChameleonProps}
 * @returns The group, for the branch's `<Svg>`
 */
const PhaseChameleon = ({ phase, color, heartColor, isDone, isBlinking, pet, idle }: PhaseChameleonProps): ReactElement => {
    const figure = CHAMELEON_ON_BRANCH[phase];
    const { outline, pupil } = PARTS[phase];
    const pose = petPose(pet);
    const own = idlePose(idle, 1 - pet.joy);
    let eye = isBlinking || own.isShut ? figure.blinking : figure.watching;
    if (isDone || pet.joy > HAPPY_FROM) eye = figure.happy;
    const looks = eye === figure.watching ? own.gaze.share : 0;
    const lookX = (own.gaze.x - pupil.x) * looks;
    const lookY = (own.gaze.y - pupil.y) * looks;
    return (
        <G>
            <G transform={pose.bodyTransform}>
                <G transform={own.bodyTransform}>
                    <G transform={`rotate(${(pose.leafAngle + own.leafAngle).toFixed(2)} ${figure.leafFoot.x} ${figure.leafFoot.y})`}>
                        <ChameleonShapes shapes={figure.leaf} color={color} />
                    </G>
                    {/* The far legs, and head and body as one outline, bent where the head is turned */}
                    <ChameleonShapes shapes={figure.body.slice(0, -1)} color={color} />
                    <Path d={bentOutline(outline, own.headAngle)} fill={chameleonTones(color).main} />
                    <G transform={`rotate(${own.headAngle.toFixed(2)} ${NECK.x} ${NECK.y})`}>
                        <ChameleonShapes shapes={eye.slice(0, 1)} color={color} />
                        <G transform={`translate(${lookX.toFixed(2)} ${lookY.toFixed(2)})`}>
                            <ChameleonShapes shapes={eye.slice(1)} color={color} />
                        </G>
                    </G>
                </G>
            </G>
            {pose.hearts.map((heart) => (
                <Path key={heart.id} d={HEART_PATH} transform={heart.transform} fill={heartColor} opacity={heart.opacity} />
            ))}
        </G>
    );
};

export default PhaseChameleon;
