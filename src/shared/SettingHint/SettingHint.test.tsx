import React from 'react';
import { act, render } from '@testing-library/react-native';
import { changeSettingInfo } from '@shared/useSettingInfo';
import SettingHint from './SettingHint';

describe('SettingHint', () => {
    it('goes away with the hints and comes back with them (#400)', async () => {
        const { queryByText } = render(<SettingHint>What it does</SettingHint>);
        expect(queryByText('What it does')).toBeTruthy();
        await act(() => changeSettingInfo({ hints: false }));
        expect(queryByText('What it does')).toBeNull();
        await act(() => changeSettingInfo({ hints: true }));
        expect(queryByText('What it does')).toBeTruthy();
    });
});
