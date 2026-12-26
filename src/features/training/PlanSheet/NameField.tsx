import React, { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextInput } from 'react-native';
import Button from '@shared/Button';
import InputField from '@shared/InputField';
import { useTranslations } from '@i18n/useTranslations';
import strings from './PlanSheet.i18n';

/** Props of {@link NameField}. */
export interface NameFieldProps {
    /** The name so far. */
    name: string;
    /** Called once with the new name, or with null when it is empty or the same; also when the field goes away with a name typed. */
    onDone: (name: string | null) => void;
}

/**
 * The field that renames a plan or a training where its name stands. Shown right in the tap that asks for it, not after waiting for
 * something, it opens the keyboard: iOS does that only while it handles a tap.
 * @param props - Component props, see {@link NameFieldProps}
 * @returns The field with its button
 */
const NameField = ({ name, onDone }: NameFieldProps): ReactElement => {
    const { t } = useTranslations(strings);
    const [typed, setTyped] = useState(name);
    const input = useRef<TextInput>(null);
    const isDone = useRef(false);
    const finish = (): void => {
        if (isDone.current) return;
        isDone.current = true;
        const next = typed.trim();
        onDone(next && next !== name ? next : null);
    };
    const finishLatest = useRef(finish);
    useEffect(() => { finishLatest.current = finish; });
    useEffect(() => {
        // On top of `autoFocus`: a menu that closes in the same tap gives the focus back to its button.
        input.current?.focus();
        // Another step, or the sheet closed: what was typed is kept.
        return () => finishLatest.current();
    }, []);
    return (
        <View style={styles.row}>
            <InputField inputRef={input} onSubmit={finish} onCard autoFocus selectTextOnFocus value={typed} onChangeText={setTyped} accessibilityLabel={t('name')} style={styles.field} testID="plan-name" />
            <Button compact title={t('common:save')} onPress={finish} testID="plan-name-save" />
        </View>
    );
};

const styles = StyleSheet.create({
    row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
    field: { flex: 1, marginBottom: 0 },
});

export default NameField;
