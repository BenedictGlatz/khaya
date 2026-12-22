import React from 'react';
import { Alert } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { clearAllData, exportAllData, getLatestWeight, importAllData, loadUserProfile, resetData, saveUserProfile } from '@core/storage';
import type { UserProfile } from '@core/storage/types';
import { shareBackupFile } from '@core/backup/shareBackupFile';
import { pickBackupFile } from '@core/backup/pickBackupFile';
import { prepareBackup } from '@core/backup/backupFile';
import { APP_VERSION } from '@core/constants/appVersion';
import { DEFAULT_PHASE_PERCENTS, DEFAULT_RANGE_LIMITERS } from '@core/calculations';
import type { RootScreenProps } from '@navigation/types';
import type { SettingsPage } from '@features/settings/settingsPages';
import { ThemeProvider } from '@theme/ThemeContext';
import SettingsScreen from './SettingsScreen';

// Writing and sharing a real file needs a device; here only the hand-over is checked.
jest.mock('@core/backup/shareBackupFile', () => ({ shareBackupFile: jest.fn(() => Promise.resolve()) }));
jest.mock('@core/backup/pickBackupFile', () => ({ pickBackupFile: jest.fn(() => Promise.resolve(null)) }));

jest.mock('@core/utils/seedDatabase', () => ({
    seedDatabase: jest.fn(() => Promise.resolve({ success: true, ingredientsAdded: 3, dishesAdded: 2 })),
}));

const navigation = { navigate: jest.fn(), popTo: jest.fn(), push: jest.fn(), goBack: jest.fn(), reset: jest.fn() };

// Without a page: the settings menu; with one: that page.
const renderScreen = (page?: SettingsPage) => {
    const route = { key: 'Settings', name: 'Settings', params: page ? { page } : undefined };
    const props = { navigation, route } as unknown as RootScreenProps<'Settings'>;
    return render(<ThemeProvider><SettingsScreen {...props} /></ThemeProvider>);
};

describe('SettingsScreen', () => {
    afterEach(() => {
        jest.restoreAllMocks();
        navigation.navigate.mockClear();
        navigation.push.mockClear();
        jest.mocked(resetData).mockClear();
        navigation.goBack.mockClear();
        navigation.reset.mockClear();
        jest.mocked(clearAllData).mockClear();
        jest.mocked(importAllData).mockClear();
        jest.mocked(pickBackupFile).mockClear();
    });

    // Presses the button of the confirmation dialog that has the given style.
    const pressDialogButton = (alertSpy: jest.SpyInstance, style: 'cancel' | 'destructive'): Promise<void> | void => {
        const buttons = alertSpy.mock.calls[0]?.[2] as Array<{ style?: string; onPress?: () => Promise<void> | void }> | undefined;
        return buttons?.find(button => button.style === style)?.onPress?.();
    };

    it('shows the version from app.json under the menu', async () => {
        const { findByText } = renderScreen();
        expect(await findByText(new RegExp(APP_VERSION.replace(/\./g, '\\.')))).toBeTruthy();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
    });

    it('lists the pages and opens each as the settings route with its page', async () => {
        const { getByTestId, queryByTestId, getByText } = renderScreen();
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        expect(getByText('SettingsScreen:header')).toBeTruthy();
        // The cloud page needs the web app's server, so the phone app does not list it.
        expect(queryByTestId('settings-open-cloud')).toBeNull();
        for (const page of ['general', 'appearance', 'home', 'goals', 'data', 'reset'] as const) {
            fireEvent.press(getByTestId(`settings-open-${page}`));
            expect(navigation.push).toHaveBeenLastCalledWith('Settings', { page });
        }
    });

    it('goes back to the tabs underneath from the tab bar (#378)', async () => {
        const { getByTestId } = renderScreen('general');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('tab-planner'));
        expect(navigation.popTo).toHaveBeenCalledWith('Tabs', { screen: 'Diet' });
    });

    it('has the language under Appearance and the cards of Start on a page of their own (#377)', async () => {
        const appearance = renderScreen('appearance');
        expect(appearance.getByTestId('language-de')).toBeTruthy();
        expect(appearance.queryByTestId('home-card-row-water')).toBeNull();
        appearance.unmount();
        const home = renderScreen('home');
        expect(await home.findByTestId('home-card-row-water')).toBeTruthy();
    });

    it('titles a page with its name from the menu', async () => {
        const { getByText, getByTestId } = renderScreen('general');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        expect(getByTestId('screen-settings-general')).toBeTruthy();
        expect(getByText('SettingsMenu:general')).toBeTruthy();
    });

    it('asks for a complete profile while there is no TDEE, and hides the preview', async () => {
        const { findAllByText, queryByText } = renderScreen('goals');
        expect(await findAllByText('PhaseCard:completeProfile')).toHaveLength(2);
        expect(queryByText('CaloriePreview:title')).toBeNull();
    });

    it('steps a phase percent and its allowed deviation, and stores them', async () => {
        jest.mocked(saveUserProfile).mockClear();
        const { getByTestId } = renderScreen('goals');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('phase-percent-bulk-more'));
        await waitFor(() => expect(saveUserProfile).toHaveBeenCalledWith(
            expect.objectContaining({ settings: expect.objectContaining({ phasePercents: expect.objectContaining({ bulk: DEFAULT_PHASE_PERCENTS.bulk + 1 }) }) }),
        ));
        fireEvent.press(getByTestId('range-cut-less'));
        await waitFor(() => expect(saveUserProfile).toHaveBeenCalledWith(
            expect.objectContaining({ settings: expect.objectContaining({ rangeLimiters: expect.objectContaining({ cut: DEFAULT_RANGE_LIMITERS.cut - 10 }) }) }),
        ));
    });

    it('steps the protein per kg of a phase and stores it, beside its recommended range (#323)', async () => {
        jest.mocked(saveUserProfile).mockClear();
        const { getByTestId } = renderScreen('goals');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        expect(getByTestId('protein-recommended-cut')).toHaveTextContent('GoalSettings:recommended');
        fireEvent.press(getByTestId('protein-cut-more'));
        await waitFor(() => expect(saveUserProfile).toHaveBeenCalledWith(
            expect.objectContaining({ settings: expect.objectContaining({ proteinPerKg: expect.objectContaining({ cut: 2.3 }) }) }),
        ));
    });

    it('switches the smart calorie target on and sets a pace in kg, showing the % beside it (#316)', async () => {
        jest.mocked(saveUserProfile).mockClear();
        const { getByTestId, queryByTestId } = renderScreen('goals');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        expect(queryByTestId('smart-tracker-rate-cut')).toBeNull();
        fireEvent.press(getByTestId('smart-tracker-confirm'));
        await waitFor(() => expect(saveUserProfile).toHaveBeenLastCalledWith(
            expect.objectContaining({ settings: expect.objectContaining({ smartTracker: expect.objectContaining({ mode: 'confirm' }) }) }),
        ));
        fireEvent.press(getByTestId('smart-tracker-rate-cut-less'));
        await waitFor(() => expect(saveUserProfile).toHaveBeenLastCalledWith(expect.objectContaining({
            settings: expect.objectContaining({ smartTracker: expect.objectContaining({ rates: expect.objectContaining({ cut: { value: -0.55, unit: 'percent' } }) }) }),
        })));
    });

    it('switches a pace to kg keeping its meaning, with the other unit beside it', async () => {
        jest.mocked(saveUserProfile).mockClear();
        jest.mocked(getLatestWeight).mockResolvedValueOnce({ date: '2026-12-20', weight: 80, timestamp: '' });
        jest.mocked(loadUserProfile).mockResolvedValueOnce({ name: 'Sam', settings: { smartTracker: { mode: 'auto' } } } as unknown as UserProfile);
        const { findByTestId, getByTestId } = renderScreen('goals');
        expect(await findByTestId('smart-tracker-equivalent-cut')).toHaveTextContent('SmartTrackerSection:equivalentKg');
        fireEvent.press(getByTestId('smart-tracker-unit-cut-kg'));
        await waitFor(() => expect(saveUserProfile).toHaveBeenLastCalledWith(expect.objectContaining({
            settings: expect.objectContaining({ smartTracker: expect.objectContaining({ rates: expect.objectContaining({ cut: { value: -0.4, unit: 'kg' } }) }) }),
        })));
        expect(getByTestId('smart-tracker-equivalent-cut')).toHaveTextContent('SmartTrackerSection:equivalentPercent');
    });

    it('stores the chosen week start day', async () => {
        jest.mocked(saveUserProfile).mockClear();
        const { getByText } = renderScreen('general');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByText('common:weekday_fri'));
        await waitFor(() => expect(saveUserProfile).toHaveBeenCalledWith(
            expect.objectContaining({ settings: expect.objectContaining({ weekStartDay: 5 }) }),
        ));
    });

    it('opens the profile and goes back', async () => {
        const { getByText, getByLabelText } = renderScreen('goals');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByText('GoalSettings:editProfile'));
        expect(navigation.navigate).toHaveBeenCalledWith('ProfileSetup');
        fireEvent.press(getByLabelText('common:back'));
        expect(navigation.goBack).toHaveBeenCalled();
    });

    it('exports everything as a backup file and offers it for sharing', async () => {
        const { getByTestId } = renderScreen('data');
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
        const { getByTestId } = renderScreen('data');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('settings-export-data'));
        await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('SettingsScreen:exportData', 'SettingsScreen:exportDataFailed'));
    });

    it('restores a picked backup after confirmation and starts over on the dashboard', async () => {
        const backup = prepareBackup({ platform: 'native', tables: { dishes: [{ id: 7 }] } }, new Date(), '1.0.0');
        jest.mocked(pickBackupFile).mockResolvedValueOnce(backup.json);
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByTestId } = renderScreen('data');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        // After the restore, the profile from the backup is there.
        jest.mocked(loadUserProfile).mockResolvedValueOnce({ name: 'Alex' } as UserProfile);
        fireEvent.press(getByTestId('settings-restore-data'));
        await waitFor(() => expect(alertSpy).toHaveBeenCalledWith(
            'SettingsScreen:restoreData', 'SettingsScreen:restoreConfirmMessage', expect.any(Array),
        ));
        await pressDialogButton(alertSpy, 'destructive');
        expect(importAllData).toHaveBeenCalledWith({ platform: 'native', tables: { dishes: [{ id: 7 }] } });
        expect(navigation.reset).toHaveBeenCalledWith({ index: 0, routes: [{ name: 'Tabs' }] });
    });

    it('does nothing when no file is picked', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByTestId } = renderScreen('data');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('settings-restore-data'));
        await waitFor(() => expect(pickBackupFile).toHaveBeenCalled());
        expect(alertSpy).not.toHaveBeenCalled();
        expect(importAllData).not.toHaveBeenCalled();
    });

    it('says so when the picked file is not a backup', async () => {
        jest.mocked(pickBackupFile).mockResolvedValueOnce('{"some":"thing"}');
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByTestId } = renderScreen('data');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('settings-restore-data'));
        await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('SettingsScreen:restoreData', 'SettingsScreen:restoreNotABackup'));
        expect(importAllData).not.toHaveBeenCalled();
    });

    it('clears all data after confirmation and starts over on the welcome screen', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByTestId } = renderScreen('reset');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('settings-clear-all-data'));
        expect(alertSpy).toHaveBeenCalledWith('SettingsScreen:clearAllData', 'SettingsScreen:clearAllDataMessage', expect.any(Array));
        await pressDialogButton(alertSpy, 'destructive');
        expect(clearAllData).toHaveBeenCalled();
        expect(navigation.reset).toHaveBeenCalledWith({ index: 0, routes: [{ name: 'Welcome' }] });
    });

    it('keeps everything when the confirmation is cancelled', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByTestId } = renderScreen('reset');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('settings-clear-all-data'));
        await pressDialogButton(alertSpy, 'cancel');
        expect(clearAllData).not.toHaveBeenCalled();
        expect(navigation.reset).not.toHaveBeenCalled();
    });

    it('stays and says so when clearing fails', async () => {
        jest.mocked(clearAllData).mockResolvedValueOnce(false);
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByTestId } = renderScreen('reset');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('settings-clear-all-data'));
        await pressDialogButton(alertSpy, 'destructive');
        expect(alertSpy).toHaveBeenLastCalledWith('SettingsScreen:clearAllData', 'SettingsScreen:clearAllDataFailed');
        expect(navigation.reset).not.toHaveBeenCalled();
    });

    it('reports what seeding added', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByText } = renderScreen('data');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByText('DataSettings:seedSampleData'));
        await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('SettingsScreen:seedSampleData', 'SettingsScreen:seedSuccess'));
    });

    it('resets the dishes after confirmation and says it is done, staying in Settings', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByTestId } = renderScreen('reset');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('settings-reset-dishes'));
        expect(alertSpy).toHaveBeenCalledWith('SettingsScreen:resetDishes', 'SettingsScreen:resetDishesMessage', expect.any(Array));
        await pressDialogButton(alertSpy, 'destructive');
        expect(resetData).toHaveBeenCalledWith('dishes');
        expect(alertSpy).toHaveBeenLastCalledWith('SettingsScreen:resetDishes', 'SettingsScreen:resetDone');
        expect(navigation.reset).not.toHaveBeenCalled();
    });

    it('offers to empty the planner and to reset the ingredients, each asking first', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByTestId } = renderScreen('reset');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('settings-reset-planner'));
        expect(alertSpy).toHaveBeenLastCalledWith('SettingsScreen:resetPlanner', 'SettingsScreen:resetPlannerMessage', expect.any(Array));
        fireEvent.press(getByTestId('settings-reset-ingredients'));
        expect(alertSpy).toHaveBeenLastCalledWith(
            'SettingsScreen:resetIngredients', 'SettingsScreen:resetIngredientsMessage', expect.any(Array),
        );
        expect(resetData).not.toHaveBeenCalled();
    });

    it('keeps everything when a reset is cancelled, and says so when one fails', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { getByTestId } = renderScreen('reset');
        await waitFor(() => expect(loadUserProfile).toHaveBeenCalled());
        fireEvent.press(getByTestId('settings-reset-planner'));
        await pressDialogButton(alertSpy, 'cancel');
        expect(resetData).not.toHaveBeenCalled();

        alertSpy.mockClear();
        jest.mocked(resetData).mockResolvedValueOnce(false);
        fireEvent.press(getByTestId('settings-reset-planner'));
        await pressDialogButton(alertSpy, 'destructive');
        expect(alertSpy).toHaveBeenLastCalledWith('SettingsScreen:resetPlanner', 'SettingsScreen:resetFailed');
    });
});
