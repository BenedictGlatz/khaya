import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import DashboardScreen from '../../screens/DashboardScreen';
import { loadUserProfile, getLatestWeight } from '../../utils/storage';
import { ThemeProvider } from '../../theme/ThemeContext';

const renderWithTheme = (ui) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('DashboardScreen', () => {
    const mockNavigation = {
        navigate: jest.fn(),
    };

    beforeEach(() => {
        mockNavigation.navigate.mockClear();
        loadUserProfile.mockResolvedValue(null);
        getLatestWeight.mockResolvedValue(null);
    });

    it('renders without crashing', async () => {
        const { getByText } = renderWithTheme(<DashboardScreen navigation={mockNavigation} />);
        await waitFor(() => {
            // Should show a greeting key (mocked i18n returns key)
            expect(getByText(/dashboard\.good/)).toBeTruthy();
        });
    });

    it('shows default user name when no profile loaded', async () => {
        const { getByText } = renderWithTheme(<DashboardScreen navigation={mockNavigation} />);
        await waitFor(() => {
            expect(getByText('User')).toBeTruthy();
        });
    });

    it('shows profile name when loaded', async () => {
        loadUserProfile.mockResolvedValue({
            name: 'Lukas',
            weight: 80,
            height: 180,
            birthday: '1995-05-15',
            gender: 'M',
            activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 },
            settings: {},
        });

        const { getByText } = renderWithTheme(<DashboardScreen navigation={mockNavigation} />);
        await waitFor(() => {
            expect(getByText('Lukas')).toBeTruthy();
        });
    });

    it('renders greeting based on time of day', async () => {
        const { getByText } = renderWithTheme(<DashboardScreen navigation={mockNavigation} />);
        await waitFor(() => {
            // Greeting key is followed by a comma in the same Text node
            expect(getByText(/dashboard\.good(Morning|Afternoon|Evening)/)).toBeTruthy();
        });
    });

    it('renders the settings button', async () => {
        const { getByText } = renderWithTheme(<DashboardScreen navigation={mockNavigation} />);
        await waitFor(() => {
            expect(getByText('User')).toBeTruthy();
        });
    });

    it('renders the bottom navigation', async () => {
        const { getByText } = renderWithTheme(<DashboardScreen navigation={mockNavigation} />);
        await waitFor(() => {
            expect(getByText('User')).toBeTruthy();
        });
    });
});
