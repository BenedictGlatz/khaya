/** The drawings of the cards that are one tick a day, made from the approved design: a large one and a small line icon each. */
import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { CHAMELEON_FRONT, ChameleonShapes } from '@shared/Chameleon';
import type { TickCardKey } from '@core/utils/tickCards';

const ART_SIZE = 80;
const ICON_SIZE = 26;
// What did not happen, or not yet, is drawn faintly.
const FAINT = 0.42;
const FRIEND_SKIN = '#F59DBB';

/** Props of {@link TickArt}. */
export interface TickArtProps {
    card: TickCardKey;
    /** Whether the day counts: the drawing is then in full colour, and the chameleons are glad. */
    isOn: boolean;
    /** The skin of the user's chameleon: the accent. */
    skin: string;
}

// The user's chameleon and a friend; glad, they lean towards each other.
const contacts = (isOn: boolean, skin: string): ReactElement => {
    const eyes = isOn ? CHAMELEON_FRONT.happy : CHAMELEON_FRONT.watching;
    const shapes = [...CHAMELEON_FRONT.body, ...eyes];
    return (
        <>
            <G transform={isOn ? 'translate(40 78) rotate(3) scale(-0.74 0.74)' : 'translate(37 78) scale(-0.74 0.74)'}>
                <ChameleonShapes shapes={shapes} color={skin} />
            </G>
            <G transform={isOn ? 'translate(77 78) rotate(-4) scale(0.5)' : 'translate(80 78) scale(0.5)'}>
                <ChameleonShapes shapes={shapes} color={FRIEND_SKIN} />
            </G>
        </>
    );
};

const sunscreen = (
    <>
        <Path d="M74 6V11M96 28H91M58.5 12.5L62 16M89.5 12.5L86 16M89.5 43.5L86 40" stroke="#F2B455" strokeWidth={5} strokeLinecap="round" />
        <Circle cx={74} cy={28} r={12} fill="#F2B455" />
        <Path d="M12 14Q12 10 16 10H62Q66 10 66 14L60 74H18Z" fill="#F6E3B8" />
        <Path d="M50 10H62Q66 10 66 14L60 74H46Z" fill="#E3C98F" />
        <Path d="M12 14Q12 10 16 10H62Q66 10 66 14L65.3 20H12.7Z" fill="#CDB077" />
        <Rect x={22} y={74} width={34} height={20} rx={5} fill="#F59E5B" />
        <Path d="M46 74H51Q56 74 56 79V89Q56 94 51 94H46Z" fill="#D9813F" />
        <Circle cx={37} cy={46} r={9} fill="#F2B455" />
    </>
);

// Two leaves for lungs, on a twig.
const lungs = (
    <>
        <Path d="M50 8V40M50 38L36 52M50 38L64 52" stroke="#7A5E47" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d="M43 30C18 34 6 58 8 92C32 94 46 80 45 56C45 45 44 37 43 30Z" fill="#B5E550" />
        <Path d="M8 92C32 94 46 80 45 56C45 45 44 37 43 30C40 58 28 78 8 92Z" fill="#8FBF3A" />
        <Path d="M57 30C82 34 94 58 92 92C68 94 54 80 55 56C55 45 56 37 57 30Z" fill="#B5E550" />
        <Path d="M92 92C68 94 54 80 55 56C55 45 56 37 57 30C60 58 72 78 92 92Z" fill="#8FBF3A" />
    </>
);

/**
 * The drawing on a large card.
 * @param props - Component props, see {@link TickArtProps}
 * @returns The drawing
 */
export const TickArt = ({ card, isOn, skin }: TickArtProps): ReactElement => {
    const drawings = { contacts: contacts(isOn, skin), sunscreen, smoking: lungs };
    return (
        <Svg width={ART_SIZE} height={ART_SIZE} viewBox="0 0 100 100" fill="none">
            <G opacity={isOn ? 1 : FAINT}>{drawings[card]}</G>
        </Svg>
    );
};

const ICONS: Readonly<Record<TickCardKey, ReactElement>> = {
    contacts: (
        <>
            <Circle cx={8.6} cy={8} r={3.4} />
            <Circle cx={17} cy={9.6} r={2.6} />
            <Path d="M2.6 19.5C2.6 16 5.2 14 8.6 14S14.6 16 14.6 19.5M17.6 15C20 15 21.6 16.7 21.6 19.5" />
        </>
    ),
    sunscreen: (
        <>
            <Path d="M6.2 3H17.8L16.2 16H7.8ZM9 16V20.2A.8.8 0 0 0 9.8 21H14.2A.8.8 0 0 0 15 20.2V16" />
            <Circle cx={12} cy={9} r={1.9} />
        </>
    ),
    smoking: <Path d="M12 2.8V9.2M12 9.2L9.6 11.6M12 9.2L14.4 11.6M9.7 8C5.6 9.2 3 13.8 3.2 20.2 7.2 20.6 10 18.6 10 15ZM14.3 8C18.4 9.2 21 13.8 20.8 20.2 16.8 20.6 14 18.6 14 15Z" />,
};

/** Props of {@link TickIcon}. */
export interface TickIconProps {
    card: TickCardKey;
    color: string;
}

/**
 * The line icon on a small tile.
 * @param props - Component props, see {@link TickIconProps}
 * @returns The icon
 */
export const TickIcon = ({ card, color }: TickIconProps): ReactElement => (
    <Svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none">
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">{ICONS[card]}</G>
    </Svg>
);
