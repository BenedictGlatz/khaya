import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { DEFAULT_PROFILE_FORM } from '@features/profile/profileForm';
import { switchActivityWeek } from '@features/profile/activityWeekForm';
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

    it('gives training days hours and weekdays of their own (#401)', () => {
        const onChange = jest.fn();
        const onWeekChange = jest.fn();
        const activities = DEFAULT_PROFILE_FORM.activities;
        const week = switchActivityWeek(null, true, activities);
        const { getByTestId } = render(
            <ThemeProvider><ActivityHoursFields values={activities} onChange={onChange} week={week} onWeekChange={onWeekChange} /></ThemeProvider>,
        );
        fireEvent.press(getByTestId('activity-type-training'));
        expect(getByTestId('activity-stressful')).toHaveTextContent('3 h');
        fireEvent.press(getByTestId('activity-stressful-more'));
        expect(onWeekChange).toHaveBeenLastCalledWith({ ...week, training: { ...week.training, stressful: '4' } });
        fireEvent.press(getByTestId('activity-weekday-mon'));
        expect(onWeekChange).toHaveBeenLastCalledWith({ ...week, days: ['normal', 'training', 'normal', 'normal', 'normal', 'normal', 'normal'] });
        expect(onChange).not.toHaveBeenCalled();
    });

    it('leaves the weekdays out while the training plan has a rhythm', () => {
        const activities = DEFAULT_PROFILE_FORM.activities;
        const { getByTestId, queryByTestId } = render(
            <ThemeProvider><ActivityHoursFields values={activities} onChange={jest.fn()} week={switchActivityWeek(null, true, activities)} onWeekChange={jest.fn()} followsRhythm /></ThemeProvider>,
        );
        expect(getByTestId('activity-follows-rhythm')).toBeTruthy();
        expect(getByTestId('activity-type-training')).toBeTruthy();
        expect(queryByTestId('activity-weekday-mon')).toBeNull();
    });

    it('shows each activity hours and the total of the day', () => {
        const { getByTestId } = renderFields();
        expect(getByTestId('activity-sleep')).toHaveTextContent('8 h');
        expect(getByTestId('activity-total')).toHaveTextContent('ActivityHoursFields:total');
    });
});
