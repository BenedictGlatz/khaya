import { useEffect, useState } from 'react';
import { onPictureRunChange, pictureRun } from '@core/ai';
import type { PictureRun } from '@core/ai';

/**
 * How the drawing of dish pictures with the user's own AI stands (#615). It goes on while the user changes pages.
 * @returns The run
 */
export const usePictureRun = (): PictureRun => {
    const [run, setRun] = useState(pictureRun);
    useEffect(() => onPictureRunChange(setRun), []);
    return run;
};
