import type { TextStyle } from 'react-native';

/**
 * Breaks a short text into lines of about the same length, where the platform can: in the browser. React Native does
 * not know the property and leaves the text as it is.
 */
export const BALANCED_TEXT = { textWrap: 'balance' } as unknown as TextStyle;
