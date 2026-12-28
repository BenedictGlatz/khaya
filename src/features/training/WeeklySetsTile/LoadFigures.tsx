import React from 'react';
import type { ReactElement } from 'react';
import type { BodyPart, LoadLevel } from '@core/training';
import { useTheme } from '@theme/ThemeContext';
import BodyShapes from './BodyShapes';
import { figureColors } from './figureColors';
import { loadColors } from './loadColors';

/** Props of {@link LoadFigures}. */
export interface LoadFiguresProps {
    /** How much endurance demands each body part; one left out not at all. */
    levelOf: ReadonlyMap<BodyPart, LoadLevel>;
    width: number;
    /** What the picture shows, for a screen reader. */
    label: string;
    /** Makes the muscles tappable. */
    onPart?: (part: BodyPart) => void;
}

/**
 * The body from the front and the back, each muscle in the tone of how much endurance demands it.
 * @param props - Component props, see {@link LoadFiguresProps}
 * @returns The two figures side by side
 */
const LoadFigures = ({ levelOf, width, label, onPart }: LoadFiguresProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const tones = loadColors(isDarkMode);
    return <BodyShapes body={figureColors(colors, isDarkMode).body} fillOf={part => tones[levelOf.get(part) ?? 'none']} width={width} label={label} onPart={onPart} />;
};

export default LoadFigures;
