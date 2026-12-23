/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { countSets } from '@core/training';
import type { TrainingSplit } from '@core/training';
import { confirmAlert } from '@core/utils/confirmAlert';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import CheckCircle from '@shared/CheckCircle';
import IconButton from '@shared/IconButton';
import InputField from '@shared/InputField';
import SheetHeader from '@shared/SheetHeader';
import { PencilIcon, PlusIcon, TrashIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET, PAGE_PADDING } from '@theme/surfaces';
import { useTrainingWords } from '../useTrainingWords';
import strings from './SplitSheet.i18n';

/** Props of {@link SplitSheet}. */
export interface SplitSheetProps {
    visible: boolean;
    splits: readonly TrainingSplit[];
    activeId: string | null;
    /** Makes a split the active one; the caller closes the sheet. */
    onChoose: (id: string) => void;
    /** Adds an empty split and answers with it, or with null when it could not be saved. */
    onAdd: () => Promise<TrainingSplit | null>;
    onRename: (split: TrainingSplit, name: string) => void;
    onDelete: (id: string) => void;
    onClose: () => void;
}

/**
 * The training plans: choose the current one, rename or delete one, and add an empty one with the plus
 * at the bottom right, whose name is then typed at once.
 * @param props - Component props, see {@link SplitSheetProps}
 * @returns The sheet
 */
const SplitSheet = ({ visible, splits, activeId, onChoose, onAdd, onRename, onDelete, onClose }: SplitSheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    // The split being renamed, with the name typed so far.
    const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);

    const close = (): void => {
        setRenaming(null);
        onClose();
    };
    const add = async (): Promise<void> => {
        const added = await onAdd();
        if (added) setRenaming({ id: added.id, name: added.name });
    };
    const finishRenaming = (split: TrainingSplit): void => {
        const name = renaming?.name.trim();
        if (name && name !== split.name) onRename(split, name);
        setRenaming(null);
    };
    const askToDelete = (split: TrainingSplit): void =>
        confirmAlert(t('deleteTitle'), t('deleteMessage', { name: split.name }), () => onDelete(split.id), undefined, { icon: 'trash' });

    return (
        <BottomSheet visible={visible} onClose={close} avoidKeyboard testID="split-sheet">
            <SheetHeader title={t('title')} onClose={close} closeTestID="split-sheet-close" />
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                {splits.map(split => (renaming?.id === split.id ? (
                    <View key={split.id} style={styles.row}>
                        <InputField
                            onCard
                            autoFocus
                            selectTextOnFocus
                            value={renaming.name}
                            onChangeText={name => setRenaming({ id: split.id, name })}
                            accessibilityLabel={t('name')}
                            style={styles.nameField}
                            testID="split-name"
                        />
                        <Button compact title={t('common:save')} onPress={() => finishRenaming(split)} testID="split-name-save" />
                    </View>
                ) : (
                    <View key={split.id} style={styles.row}>
                        <TouchableOpacity
                            style={styles.choice}
                            onPress={() => onChoose(split.id)}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: split.id === activeId }}
                            testID={`split-${split.id}`}
                        >
                            <CheckCircle checked={split.id === activeId} quiet size="small" />
                            <View style={styles.text}>
                                <Text style={styles.name}>{split.name}</Text>
                                <Text style={styles.detail}>{`${words.days(split.days.length)} · ${words.sets(countSets(split.days.flatMap(day => day.exercises)))}`}</Text>
                            </View>
                        </TouchableOpacity>
                        <IconButton onPress={() => setRenaming({ id: split.id, name: split.name })} accessibilityLabel={t('rename', { name: split.name })} testID={`split-rename-${split.id}`}>
                            <PencilIcon color={colors.text} size={18} />
                        </IconButton>
                        <IconButton onPress={() => askToDelete(split)} accessibilityLabel={t('delete', { name: split.name })} testID={`split-delete-${split.id}`}>
                            <TrashIcon color={colors.errorText} size={18} />
                        </IconButton>
                    </View>
                )))}
            </ScrollView>
            <View style={styles.add}>
                <IconButton accent haptic onPress={() => { void add(); }} accessibilityLabel={t('new')} testID="split-new">
                    <PlusIcon color={colors.onPrimary} size={24} strokeWidth={2.6} />
                </IconButton>
            </View>
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    content: { paddingHorizontal: PAGE_PADDING, paddingBottom: 12, gap: 12 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: MIN_TOUCH_TARGET },
    choice: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: MIN_TOUCH_TARGET },
    text: { flex: 1, gap: 2 },
    name: { ...TEXT.listItem, color: colors.text },
    detail: { ...TEXT.label, color: colors.textSecondary },
    nameField: { flex: 1, marginBottom: 0 },
    add: { alignItems: 'flex-end', paddingHorizontal: PAGE_PADDING, paddingTop: 4 },
});

export default SplitSheet;
