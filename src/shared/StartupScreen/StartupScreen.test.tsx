import React from 'react';
import { render } from '@testing-library/react-native';
import StartupScreen from './StartupScreen';

describe('StartupScreen', () => {
    it('says the app is starting while the database opens', () => {
        const { getByText } = render(<StartupScreen errorMessage={null} />);
        expect(getByText('StartupScreen:initializing')).toBeTruthy();
    });

    it('names the error when the database could not be opened', () => {
        const { getByText, queryByText } = render(<StartupScreen errorMessage="disk full" />);
        expect(getByText('StartupScreen:databaseError')).toBeTruthy();
        expect(queryByText('StartupScreen:initializing')).toBeNull();
    });
});
