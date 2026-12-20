import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { loadUserProfile } from '@core/storage';
import type { UserProfile } from '@core/storage/types';
import { ThemeProvider } from '@theme/ThemeContext';
import BodyFatCalculator from './BodyFatCalculator';

const PROFILE = { name: 'Sam', gender: 'M', height: 180, birthday: '1996-01-01' } as UserProfile;

const renderCalculator = (onApply = jest.fn()) => render(
    <ThemeProvider>
        <BodyFatCalculator visible onApply={onApply} onClose={jest.fn()} />
    </ThemeProvider>,
);

describe('BodyFatCalculator', () => {
    beforeEach(() => {
        jest.mocked(loadUserProfile).mockResolvedValue(PROFILE);
    });
    afterEach(() => {
        jest.mocked(loadUserProfile).mockResolvedValue(null);
    });

    it('works out the body fat from the tape with the profile\'s height, and hands it over', async () => {
        const onApply = jest.fn();
        const { getByTestId } = renderCalculator(onApply);
        await waitFor(() => expect(getByTestId('body-fat-height').props.value).toBe('180'));
        expect(getByTestId('body-fat-result')).toHaveTextContent('BodyFatCalculator:incomplete');
        fireEvent.changeText(getByTestId('body-fat-neck'), '38');
        fireEvent.changeText(getByTestId('body-fat-waist'), '85');
        expect(getByTestId('body-fat-result')).toHaveTextContent('BodyFatCalculator:result');
        fireEvent.press(getByTestId('body-fat-apply'));
        expect(onApply).toHaveBeenCalledWith(16.1, 'tape');
    });

    it('asks for the skinfolds of the chosen caliper method', async () => {
        const onApply = jest.fn();
        const { getByTestId, queryByTestId } = renderCalculator(onApply);
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('body-fat-method-threeSites'));
        expect(queryByTestId('body-fat-neck')).toBeNull();
        fireEvent.changeText(getByTestId('body-fat-chest'), '12');
        fireEvent.changeText(getByTestId('body-fat-abdomen'), '22');
        fireEvent.changeText(getByTestId('body-fat-thigh'), '16');
        fireEvent.press(getByTestId('body-fat-apply'));
        expect(onApply).toHaveBeenCalledWith(expect.any(Number), 'caliper');
    });
});
