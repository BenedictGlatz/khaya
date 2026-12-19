import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import Tag from './Tag';

describe('Tag', () => {
    it('shows its label in both tones', () => {
        for (const tone of ['neutral', 'accent'] as const) {
            const { getByTestId, unmount } = render(<ThemeProvider><Tag label="As planned" tone={tone} testID="tag" /></ThemeProvider>);
            expect(getByTestId('tag')).toHaveTextContent('As planned');
            unmount();
        }
    });
});
