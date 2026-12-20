import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { DISH_IMAGE_REFERENCES } from '@core/dishImage';
import DishPictureField from './DishPictureField';

const renderField = (image: string | null, onRemove = jest.fn()) => ({
    ...render(<ThemeProvider><DishPictureField image={image} name="Shake" kind="dinner" onRemove={onRemove} /></ThemeProvider>),
    onRemove,
});

describe('DishPictureField', () => {
    it('asks before removing the picture', () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByTestId, onRemove } = renderField(DISH_IMAGE_REFERENCES[1]?.svg ?? null);
        fireEvent.press(getByTestId('dish-picture'));
        expect(alertSpy).toHaveBeenCalledWith('DishPictureField:removeTitle', 'DishPictureField:removeMessage', expect.any(Array));
        expect(onRemove).not.toHaveBeenCalled();
        alertSpy.mockRestore();
    });

    it('shows the meal\'s drawing without a picture, and nothing to remove', () => {
        const { getAllByTestId, queryByTestId } = renderField(null);
        expect(getAllByTestId('Svg', { includeHiddenElements: true }).length).toBeGreaterThan(0);
        expect(queryByTestId('dish-picture')).toBeNull();
    });
});
