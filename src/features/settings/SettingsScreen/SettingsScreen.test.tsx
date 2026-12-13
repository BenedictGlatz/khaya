import React from 'react';
import { Alert } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { clearAllData, exportAllData, loadUserProfile, saveUserProfile } from '@core/storage';
import { shareBackupFile } from '@core/backup/shareBackupFile';
import { APP_VERSION } from '@core/constants/appVersion';
import type { RootScreenProps } from '@navigation/types';
import { ThemeProvider } from '@theme/ThemeContext';
import SettingsScreen from './SettingsScreen';

// Writing and sharing a real file needs a device; here only the hand-over is checked.
jest.mock('@core/backup/shareBackupFile', () => ({ shareBackupFile: jest.fn(() => Promise.resolve()) }));

jest.mock('@core/utils/seedDatabase', () => ({
    seedDatabase: jest.fn(() => Promise.resolve({ success: true, ingredientsAdded: 3, dishesAdded: 2 })),
}));

const navigation = { navigate: jest.fn(), goBack: jest.fn(), reset: jest.fn() };

const renderScreen = () => {
    const props = { navigation, route: { key: 'Settings', name: 'Settings' } } as unknown as RootScreenProps<'Settings'>;
    return render(<ThemeProvider><SettingsScreen {...props} /></ThemeProvider>);
};

describe('SettingsScreen', () => {
    afterEach(() => {
        jest.restoreAllMocks();
        navigation.navigate.mockClear();
        navigation.goBack.mockClear();
        navigation.reset.mockClear();
        jest.mocked(clearAllData).mockClear();
    });

    // Presses the button of the confirmation dialog that has the given style.
    const pressDialogButton = (alertSpy: jest.SpyInstance, style: 'cancel' | 'destructive'): Promise<void> | void => {
        const buttons = alertSpy.mock.calls[0]?.[2] as Array<{ style?: string; onPress?: () => Promise<void> | void }> | undefined;
        return buttons?.find(button => button.style === style)?.onPress?.();
    };

    it('shows the version from app.json', async () => {
        const { findByText } = renderScreen();
        expect(await findByText(APP_VERSION)).toBeTruthy();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
    });

    it('asks for a complete profile while there is no TDEE, and hides the preview', async () => {
        const { findAllByText, queryByText } = renderScreen();
        expect(await findAllByText('PhaseCard:completeProfile')).toHaveLength(2);
        expect(queryByText('CaloriePreview:title')).toBeNull();
    });

    it('stores the chosen week start day', async () => {
        jest.mocked(saveUserProfile).mockClear();
        const { getByText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByText('WeekStartPicker:fri'));
        await waitFor(() => expect(saveUserProfile).toHaveBeenCalledWith(
            expect.objectContaining({ settings: expect.objectContaining({ weekStartDay: 5 }) }),
        ));
    });

    it('opens the profile and goes back', async () => {
        const { getByText, getByLabelText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByText('SettingsScreen:editProfile'));
        expect(navigation.navigate).toHaveBeenCalledWith('ProfileSetup');
        fireEvent.press(getByLabelText('SettingsScreen:back'));
        expect(navigation.goBack).toHaveBeenCalled();
    });

    it('exports everything as a backup file and offers it for sharing', async () => {
        const { getByTestId } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('settings-export-data'));
        await waitFor(() => expect(shareBackupFile).toHaveBeenCalledWith(
            { fileName: expect.stringMatching(/^fitfuel-backup-\d{4}-\d{2}-\d{2}\.json$/), json: expect.stringContaining('"platform": "web"') },
            'SettingsScreen:exportData',
        ));
    });

    it('says so when the data cannot be read for the export', async () => {
        jest.mocked(exportAllData).mockResolvedValueOnce(null);
        // The screen logs the failure; keep that out of the test output.
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByTestId } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('settings-export-data'));
        await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('SettingsScreen:exportData', 'SettingsScreen:exportDataFailed'));
    });

    it('clears all data after confirmation and starts over on the welcome screen', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByTestId } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('settings-clear-all-data'));
        expect(alertSpy).toHaveBeenCalledWith('SettingsScreen:clearAllData', 'SettingsScreen:clearAllDataMessage', expect.any(Array));
        await pressDialogButton(alertSpy, 'destructive');
        expect(clearAllData).toHaveBeenCalled();
        expect(navigation.reset).toHaveBeenCalledWith({ index: 0, routes: [{ name: 'Welcome' }] });
    });

    it('keeps everything when the confirmation is cancelled', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByTestId } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('settings-clear-all-data'));
        await pressDialogButton(alertSpy, 'cancel');
        expect(clearAllData).not.toHaveBeenCalled();
        expect(navigation.reset).not.toHaveBeenCalled();
    });

    it('stays and says so when clearing fails', async () => {
        jest.mocked(clearAllData).mockResolvedValueOnce(false);
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByTestId } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('settings-clear-all-data'));
        await pressDialogButton(alertSpy, 'destructive');
        expect(alertSpy).toHaveBeenLastCalledWith('SettingsScreen:clearAllData', 'SettingsScreen:clearAllDataFailed');
        expect(navigation.reset).not.toHaveBeenCalled();
    });

    it('reports what seeding added', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByText('SettingsScreen:seedSampleData'));
        await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('SettingsScreen:seedSampleData', 'SettingsScreen:seedSuccess'));
    });
});
