import React from 'react';
import type { ReactElement } from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import ConfirmModal from './ConfirmModal';
import { ThemeProvider } from '@theme/ThemeContext';

const renderWithTheme = (ui: ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('ConfirmModal', () => {
    const baseProps = {
        visible: true,
        title: 'Delete dish?',
        message: 'This cannot be undone.',
    };

    it('shows the title, the message and the shared default labels', () => {
        const { getByText } = renderWithTheme(
            <ConfirmModal {...baseProps} onCancel={jest.fn()} onConfirm={jest.fn()} />,
        );
        expect(getByText('Delete dish?')).toBeTruthy();
        expect(getByText('This cannot be undone.')).toBeTruthy();
        // The jest mock returns keys, so these are the `common` namespace keys.
        expect(getByText('common:cancel')).toBeTruthy();
        expect(getByText('common:confirm')).toBeTruthy();
    });

    it('uses custom labels when given', () => {
        const { getByText } = renderWithTheme(
            <ConfirmModal {...baseProps} onCancel={jest.fn()} onConfirm={jest.fn()} confirmText="Delete" cancelText="Keep" />,
        );
        expect(getByText('Delete')).toBeTruthy();
        expect(getByText('Keep')).toBeTruthy();
    });

    it('calls onConfirm and onCancel from their buttons', () => {
        const onCancel = jest.fn();
        const onConfirm = jest.fn();
        const { getByText } = renderWithTheme(
            <ConfirmModal {...baseProps} onCancel={onCancel} onConfirm={onConfirm} />,
        );
        fireEvent.press(getByText('common:confirm'));
        expect(onConfirm).toHaveBeenCalledTimes(1);
        fireEvent.press(getByText('common:cancel'));
        expect(onCancel).toHaveBeenCalled();
    });
});
