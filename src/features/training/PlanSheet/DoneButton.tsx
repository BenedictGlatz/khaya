import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet } from 'react-native';
import Button from '@shared/Button';

/** Props of {@link DoneButton}. */
export interface DoneButtonProps {
    title: string;
    onPress: () => void;
    testID: string;
}

/**
 * The button at a page's lower edge that is done with it: back to where it was opened, or out of the sheet. Everything is saved by then.
 * @param props - Component props, see {@link DoneButtonProps}
 * @returns The button
 */
const DoneButton = ({ title, onPress, testID }: DoneButtonProps): ReactElement => <Button title={title} onPress={onPress} style={styles.button} testID={testID} />;

const styles = StyleSheet.create({
    button: { flex: 1, minHeight: 52, borderRadius: 26, paddingHorizontal: 12 },
});

export default DoneButton;
