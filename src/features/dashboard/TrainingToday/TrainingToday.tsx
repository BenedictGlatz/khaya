import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TodaysTrainingView } from '@features/dashboard/useTodaysTraining';
import Button from '@shared/Button';
import { PlayIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';

/** Props of {@link TrainingToday}. */
export interface TrainingTodayProps {
    training: TodaysTrainingView;
    /** Called with each tap, as to close the sheet it lies in. */
    onPress?: () => void;
}

/**
 * What to do about today's training, on its card and in the sheet of its tile (#500): start it, log it as done,
 * leave it out or train on a rest day.
 * @param props - Component props, see {@link TrainingTodayProps}
 * @returns The buttons; nothing when there is nothing to do
 */
const TrainingToday = ({ training, onPress }: TrainingTodayProps): ReactElement | null => {
    const { colors } = useTheme();
    const { action, changes } = training;
    if (!action && changes.length === 0) return null;
    const press = (run: () => void) => (): void => {
        onPress?.();
        run();
    };
    return (
        <View style={styles.buttons}>
            {action ? (
                <Button
                    title={action.title}
                    icon={action.isStart ? <PlayIcon color={colors.onPrimary} size={18} /> : undefined}
                    onPress={press(action.run)}
                    testID="training-card-open"
                />
            ) : null}
            {changes.length > 0 ? (
                <View style={styles.row}>
                    {changes.map(change => (
                        <Button key={change.key} compact haptic variant="secondary" title={change.title} onPress={press(change.run)} style={styles.change} testID={`training-card-${change.key}`} />
                    ))}
                </View>
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    buttons: { gap: 10 },
    row: { flexDirection: 'row', gap: 8 },
    // Three of them fit side by side on a narrow phone.
    change: { flex: 1, paddingHorizontal: 4 },
});

export default TrainingToday;
