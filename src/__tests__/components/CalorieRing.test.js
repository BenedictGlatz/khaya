import React from 'react';
import { render } from '@testing-library/react-native';
import CalorieRing from '../../components/CalorieRing';

describe('CalorieRing', () => {
    it('renders current calories', () => {
        const { getByText } = render(
            <CalorieRing current={1500} target={2000} />,
        );
        // toLocaleString() output depends on system locale (e.g. '1,500' or '1.500')
        expect(getByText((1500).toLocaleString())).toBeTruthy();
    });

    it('renders target text using i18n key', () => {
        const { getByText } = render(
            <CalorieRing current={1000} target={2500} />,
        );
        // The mock returns the key with interpolation replaced
        expect(getByText(/components\.calorieRing\.ofTarget/)).toBeTruthy();
    });

    it('renders with default values', () => {
        const { getByText } = render(<CalorieRing />);
        expect(getByText('0')).toBeTruthy();
    });

    it('renders with custom size', () => {
        const { getByText } = render(
            <CalorieRing current={500} target={1000} size={150} />,
        );
        expect(getByText('500')).toBeTruthy();
    });
});
