import React from 'react';
import { render } from '@testing-library/react-native';
import StartupScreen from './StartupScreen';

describe('StartupScreen', () => {
    it('says the app is starting while the database opens', () => {
        const { getByLabelText } = render(<StartupScreen errorMessage={null} />);
        expect(getByLabelText('StartupScreen:initializing')).toBeTruthy();
    });

    it('names the error when the database could not be opened', () => {
        const { getByText, queryByLabelText } = render(<StartupScreen errorMessage="disk full" />);
        expect(getByText('StartupScreen:databaseError')).toBeTruthy();
        expect(queryByLabelText('StartupScreen:initializing')).toBeNull();
    });
});
