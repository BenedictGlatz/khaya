import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import CaffeineChart from './CaffeineChart';

const NOW = new Date(2026, 11, 22, 15, 0);
const renderChart = (bedtime: Date | null) => {
    const view = render(
        <ThemeProvider>
            <CaffeineChart
                intakes={[{ id: 'a', at: new Date(2026, 11, 22, 13, 0).toISOString(), mg: 90 }]}
                now={NOW}
                bedtime={bedtime}
                settings={{ halfLifeHours: 5, thresholdMg: 35 }}
            />
        </ThemeProvider>,
    );
    fireEvent(view.getByTestId('caffeine-chart'), 'layout', { nativeEvent: { layout: { width: 320, height: 150 } } });
    return view;
};

describe('CaffeineChart', () => {
    it('draws the curve once it knows its width, with a ring for now and one for the bedtime (#391)', () => {
        // The area, the line up to now and the dashed line from there.
        const withBedtime = renderChart(new Date(2026, 11, 22, 20, 0));
        expect(withBedtime.getAllByTestId('Path')).toHaveLength(3);
        expect(withBedtime.getAllByTestId('Circle')).toHaveLength(3);
        expect(renderChart(null).getAllByTestId('Circle')).toHaveLength(2);
    });
});
