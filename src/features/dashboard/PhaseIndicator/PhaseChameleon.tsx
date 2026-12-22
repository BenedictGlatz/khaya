import React from 'react';
import type { ReactElement } from 'react';
import { G, Path } from 'react-native-svg';
import { CHAMELEON_ON_BRANCH, ChameleonShapes } from '@shared/Chameleon';
import type { GoalPhase } from '@core/calculations';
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
}

/**
 * The chameleon of the goal phase as an SVG group in its own units, feet on y = 0: blinking now and
 * then, and snuggling up with hearts while it is stroked.
 * @param props - Component props, see {@link PhaseChameleonProps}
 * @returns The group, for the branch's `<Svg>`
 */
const PhaseChameleon = ({ phase, color, heartColor, isDone, isBlinking, pet }: PhaseChameleonProps): ReactElement => {
    const figure = CHAMELEON_ON_BRANCH[phase];
    const pose = petPose(pet);
    let eye = isBlinking ? figure.blinking : figure.watching;
    if (isDone || pet.joy > HAPPY_FROM) eye = figure.happy;
    return (
        <G>
            <G transform={pose.bodyTransform}>
                <G transform={`rotate(${pose.leafAngle.toFixed(2)} ${figure.leafFoot.x} ${figure.leafFoot.y})`}>
                    <ChameleonShapes shapes={figure.leaf} color={color} />
                </G>
                <ChameleonShapes shapes={figure.body} color={color} />
                <ChameleonShapes shapes={eye} color={color} />
            </G>
            {pose.hearts.map((heart) => (
                <Path key={heart.id} d={HEART_PATH} transform={heart.transform} fill={heartColor} opacity={heart.opacity} />
            ))}
        </G>
    );
};

export default PhaseChameleon;
