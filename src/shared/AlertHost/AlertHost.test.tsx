import React from 'react';
import { Alert, Platform } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { confirmAlert, messageAlert } from '@core/utils/confirmAlert';
import AlertHost from './AlertHost';

const renderHost = () => render(
    <ThemeProvider>
        <AlertHost />
    </ThemeProvider>,
);

describe('AlertHost', () => {
    const originalOS = Platform.OS;
    // The host serves the web app and Android; the test environment is iOS otherwise.
    beforeEach(() => {
        Platform.OS = 'web';
    });
    afterEach(() => {
        Platform.OS = originalOS;
    });

    it('shows a question in the app dialog and confirms it', () => {
        const { getByText, getByTestId, queryByText } = renderHost();
        const onConfirm = jest.fn();
        act(() => confirmAlert('Tick off the week', 'All 3 meals', onConfirm, 'Tick off', { danger: false, icon: 'check' }));

        expect(getByText('Tick off the week')).toBeTruthy();
        expect(getByText('All 3 meals')).toBeTruthy();
        fireEvent.press(getByTestId('alert-confirm'));
        expect(onConfirm).toHaveBeenCalledTimes(1);
        expect(queryByText('Tick off the week')).toBeNull();
    });

    it('does nothing when the question is cancelled', () => {
        const { getByText, queryByText } = renderHost();
        const onConfirm = jest.fn();
        act(() => confirmAlert('Delete?', 'Gone for good', onConfirm));
        fireEvent.press(getByText('common:cancel'));
        expect(onConfirm).not.toHaveBeenCalled();
        expect(queryByText('Delete?')).toBeNull();
    });

    it('shows messages one after another, each closed with OK', () => {
        const { getByText, getByTestId, queryByText } = renderHost();
        act(() => {
            messageAlert('First', 'One', 'warning');
            messageAlert('Second', 'Two');
        });
        expect(getByText('First')).toBeTruthy();
        expect(queryByText('Second')).toBeNull();
        fireEvent.press(getByTestId('alert-ok'));
        expect(getByText('Second')).toBeTruthy();
        fireEvent.press(getByTestId('alert-ok'));
        expect(queryByText('Second')).toBeNull();
    });

    it('gives the questions back to the browser once unmounted', () => {
        const { unmount } = renderHost();
        unmount();
        const confirmSpy = jest.fn(() => false);
        Object.defineProperty(window, 'confirm', { value: confirmSpy, configurable: true });
        confirmAlert('Title', 'Message', jest.fn());
        expect(confirmSpy).toHaveBeenCalledWith('Title\n\nMessage');
    });

    it('leaves the questions to the system alert on iOS', () => {
        Platform.OS = 'ios';
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const { queryByText } = renderHost();
        act(() => confirmAlert('Title', 'Message', jest.fn()));
        expect(alertSpy).toHaveBeenCalled();
        expect(queryByText('Title')).toBeNull();
        alertSpy.mockRestore();
    });
});
