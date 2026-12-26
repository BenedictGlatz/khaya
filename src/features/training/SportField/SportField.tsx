import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import FilterChips from '@shared/FilterChips';
import InputField from '@shared/InputField';
import { useTranslations } from '@i18n/useTranslations';
import { useTrainingWords } from '../useTrainingWords';
import strings from './SportField.i18n';

// No sport has an empty name, so it stands for one still to be named.
const UNNAMED = '';

/** Props of {@link SportField}. */
export interface SportFieldProps {
    /** The sports to choose from. */
    sports: readonly string[];
    /** The chosen sport; empty while a new one has no name yet. */
    value: string;
    onChange: (sport: string) => void;
}

/**
 * The sport of an exercise: one of those there are, or a new one by its name.
 * @param props - Component props, see {@link SportFieldProps}
 * @returns The field
 */
const SportField = ({ sports, value, onChange }: SportFieldProps): ReactElement => {
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const [isNaming, setIsNaming] = useState(value === UNNAMED);
    const choose = (sport: string): void => {
        setIsNaming(sport === UNNAMED);
        onChange(sport);
    };
    return (
        <View style={styles.container}>
            <FilterChips
                chips={[...sports.map(sport => ({ key: sport, label: words.sport(sport) })), { key: UNNAMED, label: t('other') }]}
                selected={isNaming ? UNNAMED : value}
                onSelect={choose}
                testIDPrefix="exercise-sport"
            />
            {isNaming ? <InputField label={t('name')} value={value} onChangeText={onChange} autoFocus style={styles.field} testID="exercise-sport-name" /> : null}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { gap: 12 },
    field: { marginBottom: 0 },
});

export default SportField;
