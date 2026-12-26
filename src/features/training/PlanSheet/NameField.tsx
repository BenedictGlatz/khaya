import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Button from '@shared/Button';
import InputField from '@shared/InputField';
import { useTranslations } from '@i18n/useTranslations';
import strings from './PlanSheet.i18n';

/** Props of {@link NameField}. */
export interface NameFieldProps {
    /** The name so far. */
    name: string;
    /** Called with the new name, or with null when it is empty or the same. */
    onDone: (name: string | null) => void;
}

/**
 * The field that renames a plan or a training where its name stands.
 * @param props - Component props, see {@link NameFieldProps}
 * @returns The field with its button
 */
const NameField = ({ name, onDone }: NameFieldProps): ReactElement => {
    const { t } = useTranslations(strings);
    const [typed, setTyped] = useState(name);
    const next = typed.trim();
    return (
        <View style={styles.row}>
            <InputField onCard autoFocus selectTextOnFocus value={typed} onChangeText={setTyped} accessibilityLabel={t('name')} style={styles.field} testID="plan-name" />
            <Button compact title={t('common:save')} onPress={() => onDone(next && next !== name ? next : null)} testID="plan-name-save" />
        </View>
    );
};

const styles = StyleSheet.create({
    row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
    field: { flex: 1, marginBottom: 0 },
});

export default NameField;
