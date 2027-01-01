import type { StyleProp, ViewStyle } from 'react-native';

/** Props of `TimeField`. */
export interface TimeFieldProps {
    label: string;
    /** The time as 'HH:MM', or as far as it is typed; empty for none. */
    value: string;
    onChangeText: (text: string) => void;
    /** What stands in the field while it is empty. */
    placeholder?: string;
    error?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}
