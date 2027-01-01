import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { createImportKey } from '@core/healthImport';
import { copyText } from '@core/share';
import HealthImportSection from './HealthImportSection';

jest.mock('@core/healthImport', () => ({
    createImportKey: jest.fn(),
    SHORTCUT_HEART_PATH: '/api/shortcut/heart',
    SHORTCUT_SLEEP_PATH: '/api/shortcut/sleep',
    SHORTCUT_STEPS_PATH: '/api/shortcut/steps',
    SHORTCUT_WEIGHT_PATH: '/api/shortcut/weight',
}));
jest.mock('@core/share', () => ({ copyText: jest.fn().mockResolvedValue(true) }));

const renderSection = () =>
    render(<ThemeProvider><HealthImportSection origin="https://app.example" /></ThemeProvider>);

describe('HealthImportSection', () => {
    it('shows the address, then the new key, and copies it', async () => {
        jest.mocked(createImportKey).mockResolvedValue({ key: 'secret-key' });
        const { getByTestId, findByTestId, findByText } = renderSection();
        expect(getByTestId('health-import-address').props.children).toBe('https://app.example/api/shortcut/weight');

        fireEvent.press(getByTestId('health-import-create-key'));
        expect((await findByTestId('health-import-key')).props.children).toBe('secret-key');

        fireEvent.press(getByTestId('health-import-copy-key-button'));
        expect(await findByText('HealthImportSection:copied')).toBeTruthy();
        expect(copyText).toHaveBeenCalledWith('secret-key');
        expect(getByTestId('health-import-copy-key').props.accessibilityLabel).toBe('HealthImportSection:copied');
    });

    it('copies the address from its field', async () => {
        const { getByTestId, findByLabelText } = renderSection();
        fireEvent.press(getByTestId('health-import-copy-address'));
        expect(await findByLabelText('HealthImportSection:copied')).toBeTruthy();
        expect(copyText).toHaveBeenCalledWith('https://app.example/api/shortcut/weight');
    });

    it('shows the address for the steps and how to set up their Shortcut (#546)', async () => {
        const { getByTestId, getByText, findByLabelText } = renderSection();
        fireEvent.press(getByTestId('health-import-copy-steps-address'));
        expect(await findByLabelText('HealthImportSection:copied')).toBeTruthy();
        expect(copyText).toHaveBeenCalledWith('https://app.example/api/shortcut/steps');
        expect(getByText('4. HealthImportSection:stepsSetup4')).toBeTruthy();
    });

    it('shows the address for the sleep and how to set up its Shortcut (#530)', () => {
        const { getByTestId, getByText } = renderSection();
        expect(getByTestId('health-import-sleep-address').props.children).toBe('https://app.example/api/shortcut/sleep');
        expect(getByText('4. HealthImportSection:sleepSetup4')).toBeTruthy();
    });

    it('shows the address for the heart and how to set up its Shortcut (#556)', () => {
        const { getByTestId, getByText } = renderSection();
        expect(getByTestId('health-import-heart-address').props.children).toBe('https://app.example/api/shortcut/heart');
        expect(getByText('5. HealthImportSection:heartSetup5')).toBeTruthy();
    });

    it('says when the database is not set up yet', async () => {
        jest.mocked(createImportKey).mockResolvedValue({ error: 'not-configured' });
        const { getByTestId, findByText, queryByTestId } = renderSection();
        fireEvent.press(getByTestId('health-import-create-key'));
        expect(await findByText('HealthImportSection:notConfigured')).toBeTruthy();
        expect(queryByTestId('health-import-key')).toBeNull();
    });
});
