import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { trainingStart } from '@core/training';
import { ThemeProvider } from '@theme/ThemeContext';
import TrainingExperienceField from './TrainingExperienceField';

it('starts at zero, steps in years and names the level', () => {
    const onChange = jest.fn();
    const field = (since: string | null) => <ThemeProvider><TrainingExperienceField since={since} onChange={onChange} /></ThemeProvider>;
    const { getByTestId, rerender } = render(field(null));
    expect(getByTestId('profile-level')).toHaveTextContent('TrainingExperienceField:unknown');
    fireEvent.press(getByTestId('profile-experience-more'));
    expect(onChange).toHaveBeenLastCalledWith(trainingStart(0, new Date()));

    rerender(field(trainingStart(4, new Date())));
    expect(getByTestId('profile-level')).toHaveTextContent('TrainingExperienceField:advanced');
    fireEvent.press(getByTestId('profile-experience-less'));
    expect(onChange).toHaveBeenLastCalledWith(trainingStart(3, new Date()));
});
