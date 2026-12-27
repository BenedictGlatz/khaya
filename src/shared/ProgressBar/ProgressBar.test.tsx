import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import ProgressBar from './ProgressBar';

const partWidths = (ui: React.ReactElement): unknown[] => {
    const { getByTestId } = render(<ThemeProvider>{ui}</ThemeProvider>);
    const track = getByTestId('bar');
    return track.children.map((child: unknown) => {
        const style = [(child as { props: { style: unknown } }).props.style].flat(3) as { width?: unknown }[];
        return style.find(part => part && part.width !== undefined)?.width;
    });
};

describe('ProgressBar', () => {
    it('fills as far as the progress, at most fully', () => {
        expect(partWidths(<ProgressBar progress={0.25} testID="bar" />)).toEqual(['25%']);
        expect(partWidths(<ProgressBar progress={3} testID="bar" />)).toEqual(['100%']);
    });

    it('adds what was made in another way, never past the end', () => {
        expect(partWidths(<ProgressBar progress={0.5} also={0.25} testID="bar" />)).toEqual(['50%', '25%']);
        expect(partWidths(<ProgressBar progress={0.75} also={0.5} testID="bar" />)).toEqual(['75%', '25%']);
    });

    it('adds the overshoot as a second part', () => {
        expect(partWidths(<ProgressBar progress={0.9} over={0.1} size="thick" testID="bar" />)).toEqual(['90%', '10%']);
    });
});
