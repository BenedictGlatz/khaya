import React from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import ArcGauge from './ArcGauge';

describe('ArcGauge', () => {
    it('shows what stands inside it and at its bottom', () => {
        const { getByText, getByTestId } = render(
            <ThemeProvider>
                <ArcGauge filled={0.5} footer={<Text>Tick</Text>} testID="gauge">
                    <Text>1,440</Text>
                </ArcGauge>
            </ThemeProvider>,
        );
        expect(getByTestId('gauge')).toBeTruthy();
        expect(getByText('1,440')).toBeTruthy();
        expect(getByText('Tick')).toBeTruthy();
    });
});
