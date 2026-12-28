import React, { useId } from 'react';
import type { ReactElement } from 'react';
import type { BodyPart, SetsStatus } from '@core/training';
import { useTheme } from '@theme/ThemeContext';
import BodyShapes from './BodyShapes';
import MuscleStripes from './MuscleStripes';
import { figureColors } from './figureColors';

/** Props of {@link BodyFigures}. */
export interface BodyFiguresProps {
    /** How well each body part is trained; one left out is untrained. */
    statusOf: ReadonlyMap<BodyPart, SetsStatus>;
    width: number;
    /** What the picture shows, for a screen reader. */
    label: string;
}

/**
 * The body from the front and the back, each muscle coloured by how well the week's sets train it.
 * @param props - Component props, see {@link BodyFiguresProps}
 * @returns The two figures side by side
 */
const BodyFigures = ({ statusOf, width, label }: BodyFiguresProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const stripes = `stripes-${useId().replace(/\W/g, '')}`;
    const paint = figureColors(colors, isDarkMode);
    const fillOf = (part: BodyPart): string => {
        const status = statusOf.get(part) ?? 'untrained';
        return status === 'low' ? `url(#${stripes})` : paint.muscle[status];
    };
    return <BodyShapes body={paint.body} fillOf={fillOf} width={width} label={label}><MuscleStripes id={stripes} paint={paint} /></BodyShapes>;
};

export default BodyFigures;
