import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TodaysTrainingView } from '@features/dashboard/useTodaysTraining';
import Button from '@shared/Button';

/** Props of {@link TrainingToday}. */
export interface TrainingTodayProps {
    training: TodaysTrainingView;
    /** Called with each tap, as to close the sheet it lies in. */
    onPress?: () => void;
}

/**
 * What to do about today's training, on its card and in the sheet of its tile (#500): open it, log it as done,
 * leave it out or train on a rest day.
 * @param props - Component props, see {@link TrainingTodayProps}
 * @returns The buttons; nothing when there is nothing to do
 */
const TrainingToday = ({ training, onPress }: TrainingTodayProps): ReactElement | null => {
    const { action, changes, open } = training;
    if (!action && changes.length === 0) return null;
    const press = (run: () => void) => (): void => {
        onPress?.();
        run();
    };
    return (
        <View style={styles.buttons}>
            {action ? <Button title={action} onPress={press(open)} testID="training-card-open" /> : null}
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
    row: { flexDirection: 'row', gap: 10 },
    change: { flex: 1 },
});

export default TrainingToday;
