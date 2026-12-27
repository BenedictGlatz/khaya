/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Exercise } from '@core/training';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { MinusIcon, PlusIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { FONT_FAMILY } from '@theme/typography';
import strings from './ExerciseBrowser.i18n';

/** Props of {@link PickButtons}. */
export interface PickButtonsProps {
    exercise: Pick<Exercise, 'id' | 'name'>;
    /** How often it is in the training. */
    times: number;
    onAdd: () => void;
    /** Takes it out once. */
    onRemove: () => void;
}

/**
 * The plus that puts an exercise into a training; once it is there, it turns into − 1 × +.
 * @param props - Component props, see {@link PickButtonsProps}
 * @returns The buttons
 */
const PickButtons = ({ exercise: { id, name }, times, onAdd, onRemove }: PickButtonsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const button = (action: 'add' | 'remove', label: string, color: string, onPress: () => void): ReactElement => (
        // By key, so that the plus stays the same button when the minus appears before it, and keeps the focus.
        <Pressable key={action} style={styles.button} onPress={withTapFeedback(onPress)} accessibilityRole="button" accessibilityLabel={label} testID={`exercise-${id}-${action}`}>
            {action === 'add' ? <PlusIcon color={color} size={times > 0 ? 18 : 22} strokeWidth={2.8} /> : <MinusIcon color={color} size={18} strokeWidth={2.8} />}
            <HapticTap />
        </Pressable>
    );
    if (times === 0) return <View style={styles.plus}>{button('add', t('add', { name }), colors.primaryText, onAdd)}</View>;
    return (
        <View style={styles.picked}>
            {button('remove', t('remove', { name }), colors.onPrimary, onRemove)}
            <Text style={styles.times} testID={`picked-${id}`}>{`${times} ×`}</Text>
            {button('add', t('addMore', { name }), colors.onPrimary, onAdd)}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    button: { width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET, alignItems: 'center', justifyContent: 'center' },
    plus: { marginRight: -8 },
    picked: { flexDirection: 'row', alignItems: 'center', marginRight: -8, borderRadius: MIN_TOUCH_TARGET / 2, backgroundColor: colors.primary },
    times: { fontFamily: FONT_FAMILY.display700, fontSize: 17, minWidth: 26, textAlign: 'center', color: colors.onPrimary },
});

export default PickButtons;
