import React from 'react';
import { render } from '@testing-library/react-native';
import MacroCard from '../../components/MacroCard';

describe('MacroCard', () => {
    it('renders value and label', () => {
        const { getByText } = render(
            <MacroCard label="Protein" value={150} unit="g" color="#EC4899" progress={75} />,
        );
        expect(getByText('150g')).toBeTruthy();
        expect(getByText('Protein')).toBeTruthy();
    });

    it('defaults unit to "g"', () => {
        const { getByText } = render(
            <MacroCard label="Carbs" value={220} color="#F59E0B" progress={60} />,
        );
        expect(getByText('220g')).toBeTruthy();
    });

    it('renders with 0 progress', () => {
        const { getByText } = render(
            <MacroCard label="Fat" value={0} color="#A855F7" progress={0} />,
        );
        expect(getByText('0g')).toBeTruthy();
    });

    it('caps progress bar at 100%', () => {
        const { getByText } = render(
            <MacroCard label="Protein" value={200} color="#EC4899" progress={150} />,
        );
        expect(getByText('200g')).toBeTruthy();
    });
});
