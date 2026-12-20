import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { DEFAULT_PROFILE_FORM } from '@features/profile/profileForm';
import ActivityHoursFields from './ActivityHoursFields';

const renderFields = (values = DEFAULT_PROFILE_FORM.activities, onChange = jest.fn()) => render(
    <ThemeProvider><ActivityHoursFields values={values} onChange={onChange} /></ThemeProvider>,
);

describe('ActivityHoursFields', () => {
    it('steps an activity an hour up or down', () => {
        const onChange = jest.fn();
        const { getByTestId } = renderFields(DEFAULT_PROFILE_FORM.activities, onChange);
        fireEvent.press(getByTestId('activity-sleep-more'));
        expect(onChange).toHaveBeenCalledWith('sleep', '9');
        fireEvent.press(getByTestId('activity-sit-less'));
        expect(onChange).toHaveBeenCalledWith('sit', '8');
    });

    it('shows each activity hours and the total of the day', () => {
        const { getByTestId } = renderFields();
        expect(getByTestId('activity-sleep')).toHaveTextContent('8 h');
        expect(getByTestId('activity-total')).toHaveTextContent('ActivityHoursFields:total');
    });
});
