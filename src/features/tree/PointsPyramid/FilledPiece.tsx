import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { ClipPath, Defs, G, Path } from 'react-native-svg';
import { lipPath, sidePath } from './cone';
import type { Cone } from './cone';
import { useSvgId } from './useSvgId';

// The cut reaches past the piece, whose lower line hangs down in the middle.
const CUT_ABOVE = 12;
const CUT_BELOW = 30;

/** Props of {@link FilledPiece}. */
export interface FilledPieceProps {
    cone: Cone;
    /** The outline. */
    path: string;
    /** The heights of its upper and lower line. */
    upper: number;
    lower: number;
    /** How much of it is filled, 0 to 1, from its left side on. */
    share: number;
    /** The rays it lies between. */
    from?: number;
    to?: number;
    fill: string;
    rest: string;
    onFill: string;
    onRest: string;
    /** How dark its lower lip is; 0 for none. */
    lipOpacity: number;
    /** Draws the words in a colour. */
    words: (color: string) => ReactNode;
}

/**
 * A piece of the pyramid, filled up to a share of it: two tones cut along a ray from the tip, a darker lower lip, and words that
 * change their colour at the cut. For that they are drawn twice; whatever holds the drawing says them to a screen reader.
 * @param props - Component props, see {@link FilledPieceProps}
 * @returns The piece, to be put in an `Svg`
 */
const FilledPiece = ({ cone, path, upper, lower, share, from = 0, to = 1, fill, rest, onFill, onRest, lipOpacity, words }: FilledPieceProps): ReactElement => {
    const { id, url } = useSvgId('piece');
    const isCut = share > 0 && share < 1;
    const cut = from + (to - from) * share;
    const sideOf = (side: 'left' | 'right'): string => sidePath(cone, cut, upper - CUT_ABOVE, lower + CUT_BELOW, side);
    return (
        <>
            <Defs>
                <ClipPath id={id('shape')}><Path d={path} /></ClipPath>
                {isCut ? <ClipPath id={id('left')}><Path d={sideOf('left')} /></ClipPath> : null}
                {isCut ? <ClipPath id={id('right')}><Path d={sideOf('right')} /></ClipPath> : null}
            </Defs>
            <G clipPath={url('shape')}>
                <Path d={path} fill={share >= 1 ? fill : rest} />
                {isCut ? <Path d={sideOf('left')} fill={fill} /> : null}
                {lipOpacity > 0 ? <Path d={lipPath(cone, lower)} fill="#000000" fillOpacity={lipOpacity} /> : null}
            </G>
            {isCut ? (
                <>
                    <G clipPath={url('left')}>{words(onFill)}</G>
                    <G clipPath={url('right')}>{words(onRest)}</G>
                </>
            ) : words(share > 0 ? onFill : onRest)}
        </>
    );
};

export default FilledPiece;
