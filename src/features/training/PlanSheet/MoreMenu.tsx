import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { CopyIcon, PencilIcon, PlayIcon, TrashIcon } from '@shared/icons';
import IconButton from '@shared/IconButton';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import PopupMenu, { useMenuAnchor } from '../PopupMenu';
import type { MenuEntry } from '../PopupMenu';
import { MoreIcon } from '../TrainingIcons';
import strings from './PlanSheet.i18n';

const MENU_WIDTH = 210;

/** Props of {@link MoreMenu}. */
export interface MoreMenuProps {
    /** What it is about. */
    name: string;
    onCopy: () => void;
    onRename: () => void;
    onDelete: () => void;
    /** Starts a workout of it, or goes on with it: with its name in the menu, for a training with exercises. */
    start?: { label: string; onPress: () => void };
    /** On a round button, beside a title; else three dots alone, in a row. */
    isButton?: boolean;
    testID: string;
}

/**
 * The three dots of a plan or a training: copy, rename, delete, and start for a training.
 * @param props - Component props, see {@link MoreMenuProps}
 * @returns The button with its menu
 */
const MoreMenu = ({ name, onCopy, onRename, onDelete, start, isButton = false, testID }: MoreMenuProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const { ref, anchor, open, close } = useMenuAnchor();
    const label = t('moreAbout', { name });

    const copy: MenuEntry = { key: 'copy', label: t('copy'), mark: <CopyIcon color={colors.text} size={20} strokeWidth={2.3} />, onPress: onCopy, testID: `${testID}-copy` };
    const rename: MenuEntry = { key: 'rename', label: t('rename'), mark: <PencilIcon color={colors.text} size={20} strokeWidth={2.3} />, onPress: onRename, testID: `${testID}-rename` };
    const remove: MenuEntry = { key: 'delete', label: t('common:delete'), mark: <TrashIcon color={colors.errorText} size={20} strokeWidth={2.3} />, tone: 'danger', onPress: onDelete, testID: `${testID}-delete` };
    const first: MenuEntry[] = start ? [{ key: 'start', label: start.label, mark: <PlayIcon color={colors.text} size={20} />, onPress: start.onPress, testID: `${testID}-start` }] : [];
    const entries = [...first, ...(isButton ? [rename, copy, remove] : [copy, rename, remove])].map(entry => ({
        ...entry,
        onPress: () => {
            close();
            entry.onPress();
        },
    }));

    return (
        <View ref={ref} collapsable={false}>
            {isButton ? (
                <IconButton onPress={() => open()} accessibilityLabel={label} testID={testID}><MoreIcon color={colors.text} size={20} /></IconButton>
            ) : (
                <Pressable style={[styles.dots, anchor ? { backgroundColor: colors.surfaceLight } : null]} onPress={() => open()} accessibilityRole="button" accessibilityLabel={label} testID={testID}>
                    <MoreIcon color={colors.textSecondary} />
                </Pressable>
            )}
            <PopupMenu anchor={anchor} entries={entries} width={MENU_WIDTH} onClose={close} testID={`${testID}-menu`} />
        </View>
    );
};

const styles = StyleSheet.create({
    dots: { width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET, borderRadius: MIN_TOUCH_TARGET / 2, alignItems: 'center', justifyContent: 'center' },
});

export default MoreMenu;
