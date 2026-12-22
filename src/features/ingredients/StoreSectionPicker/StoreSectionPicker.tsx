/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, View, Text, StyleSheet, TouchableOpacity, TextInput, Pressable } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_RADIUS, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import CheckCircle from '@shared/CheckCircle';
import { useTranslations } from '@i18n/useTranslations';
import { loadSectionNames, saveSectionNames, deleteSection, moveSection } from '@core/storage';
import type { SectionNames } from '@core/storage/types';
import ConfirmModal from '@shared/ConfirmModal';
import { GripIcon, PlusIcon, TrashIcon } from '@shared/icons';
import { useDragReorder } from '@shared/useDragReorder';
import { moveSectionKey } from '@core/storage/api/sectionOrder';
import { DRAG_LONG_PRESS_MS } from '@core/constants';
import { nextSectionKey, selectionAfterSectionDelete, sortSectionKeys } from '../ingredientForm';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { PencilIcon } from '@shared/icons';
import strings from './StoreSectionPicker.i18n';

const ICON_HIT_SLOP = { top: 14, bottom: 14, left: 14, right: 14 };

/** Props of {@link StoreSectionPicker}. */
export interface StoreSectionPickerProps {
    /** The selected section key, '' for none. */
    selected: string;
    onSelect: (sectionKey: string) => void;
    /** Told when a section is picked up and put down, so the form can stop scrolling meanwhile. */
    onDragChange?: (dragging: boolean) => void;
    /** Told the section names whenever they are loaded or change, to show the chosen one elsewhere. */
    onNamesChange?: (names: SectionNames) => void;
}

/**
 * The store sections to file an ingredient under (#243): tap one to pick it, or none; tap its
 * pencil to rename it in place, where a bin also deletes it; hold a row and drag it to put the
 * sections in the store's order; add sections. Section names are shared by all ingredients and
 * saved as they are typed.
 * @param props - Component props, see {@link StoreSectionPickerProps}
 * @returns The section list
 */
const StoreSectionPicker = ({ selected, onSelect, onDragChange, onNamesChange }: StoreSectionPickerProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const [sectionNames, setSectionNames] = useState<SectionNames>({});
    // The section waiting for the user to confirm its deletion.
    const [sectionToDelete, setSectionToDelete] = useState<string | null>(null);
    // The section whose name is being typed, or null.
    const [editingKey, setEditingKey] = useState<string | null>(null);

    useEffect(() => {
        loadSectionNames().then(setSectionNames);
    }, []);
    useEffect(() => {
        onNamesChange?.(sectionNames);
    }, [sectionNames, onNamesChange]);

    const sectionKeys = sortSectionKeys(Object.keys(sectionNames));
    const placeholderFor = (key: string): string => t('sectionPlaceholder', { num: key });

    const renameSection = async (key: string, name: string): Promise<void> => {
        const updated = { ...sectionNames, [key]: name };
        setSectionNames(updated);
        await saveSectionNames(updated);
    };

    const addSection = async (): Promise<void> => {
        const key = nextSectionKey(sectionKeys);
        const updated = { ...sectionNames, [key]: placeholderFor(key) };
        setSectionNames(updated);
        await saveSectionNames(updated);
        onSelect(key);
        setEditingKey(key);
    };

    const confirmDelete = async (): Promise<void> => {
        if (sectionToDelete === null) return;
        const renumbered = await deleteSection(sectionToDelete);
        if (renumbered) {
            setSectionNames(renumbered);
            onSelect(selectionAfterSectionDelete(selected, sectionToDelete));
        }
        setSectionToDelete(null);
    };

    // A long press picks a section up; dragging it up or down moves it in the
    // store's order. The list shows the new order at once, while storage renumbers
    // the sections and their ingredients; the selection follows its section.
    const moveTo = (fromIndex: number, toIndex: number): void => {
        const fromKey = sectionKeys[fromIndex];
        if (fromKey === undefined) return;
        const { names, renumbered } = moveSectionKey(sectionNames, fromKey, toIndex);
        setSectionNames(names);
        const newSelection = renumbered.get(selected);
        if (newSelection) onSelect(newSelection);
        void moveSection(fromKey, toIndex);
    };
    const drag = useDragReorder(sectionKeys.length, moveTo);
    // Picking a section up blurs an open name field (#211). The field must stay
    // mounted while the finger holds the section: it is the element under the
    // finger, and the touch moves of a removed element reach nothing, so the
    // section would not follow (#231). It closes when the finger lets go.
    const pickingUp = useRef(false);
    const pickUp = (index: number): void => {
        pickingUp.current = true;
        drag.start(index);
        pickingUp.current = false;
    };
    const endEditing = (): void => {
        if (!pickingUp.current) setEditingKey(null);
    };
    const isDragging = drag.draggedIndex !== null;
    // When a drag ends, a name field kept open for it closes (adjusted while rendering, not in an effect).
    const [wasDragging, setWasDragging] = useState(false);
    if (wasDragging !== isDragging) {
        setWasDragging(isDragging);
        if (!isDragging) setEditingKey(null);
    }
    useEffect(() => {
        onDragChange?.(isDragging);
    }, [isDragging, onDragChange]);

    const noneSelected = selected === '';

    return (
        <View style={styles.container} {...drag.panHandlers}>
            <Text style={styles.hint}>{t('hint')}</Text>

            {sectionKeys.map((key, index) => {
                const isSelected = selected === key;
                const isPickedUp = drag.draggedIndex === index;
                const isEditing = editingKey === key;
                return (
                    <Animated.View
                        key={key}
                        testID={`section-row-${key}`}
                        onLayout={drag.rowLayout(index)}
                        style={[
                            styles.row,
                            isSelected ? styles.selectedRow : null,
                            drag.rowMotion(index),
                            isPickedUp ? styles.pickedUp : null,
                        ]}
                    >
                        {/* The whole row: a tap selects the section, a long press picks it up to drag. */}
                        <Pressable
                            style={styles.rowButton}
                            onPress={() => onSelect(key)}
                            onLongPress={() => pickUp(index)}
                            onPressIn={drag.pressIn}
                            onPressOut={drag.release}
                            delayLongPress={DRAG_LONG_PRESS_MS}
                            accessibilityRole="radio"
                            accessibilityState={{ selected: isSelected }}
                        >
                            <View accessibilityLabel={t('moveSection')}>
                                <GripIcon color={colors.textSecondary} size={18} />
                            </View>
                            <Text selectable={false} style={styles.number}>{key}</Text>
                            {isEditing ? (
                                <TextInput
                                    style={[styles.name, styles.nameInput]}
                                    value={sectionNames[key] ?? ''}
                                    onChangeText={name => renameSection(key, name)}
                                    placeholder={placeholderFor(key)}
                                    placeholderTextColor={colors.textMuted}
                                    onBlur={endEditing}
                                    onSubmitEditing={() => setEditingKey(null)}
                                    editable={!isPickedUp}
                                    returnKeyType="done"
                                    autoFocus
                                    testID={`section-name-input-${key}`}
                                />
                            ) : (
                                <Text selectable={false} numberOfLines={1} style={styles.name} testID={`section-name-${key}`}>
                                    {sectionNames[key] || placeholderFor(key)}
                                </Text>
                            )}
                        </Pressable>

                        {/* Separate touchables, so a tap on the pencil or the bin never selects the row. */}
                        {isEditing ? (
                            <TouchableOpacity
                                onPress={() => setSectionToDelete(key)}
                                hitSlop={ICON_HIT_SLOP}
                                style={styles.iconButton}
                                accessibilityRole="button"
                                accessibilityLabel={t('deleteSection')}
                                testID={`section-delete-${key}`}
                            >
                                <TrashIcon color={colors.errorText} size={18} />
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity
                                onPress={() => setEditingKey(key)}
                                hitSlop={ICON_HIT_SLOP}
                                style={styles.iconButton}
                                accessibilityRole="button"
                                accessibilityLabel={t('renameSection')}
                                testID={`section-rename-${key}`}
                            >
                                <PencilIcon color={colors.textSecondary} size={18} />
                            </TouchableOpacity>
                        )}
                        <CheckCircle checked={isSelected} quiet />
                    </Animated.View>
                );
            })}

            {/* No section: last, as the design lists it. */}
            <Pressable
                onPress={() => onSelect('')}
                style={[styles.row, styles.rowButton, noneSelected ? styles.selectedRow : null]}
                accessibilityRole="radio"
                accessibilityState={{ selected: noneSelected }}
                testID="section-row-none"
            >
                <View style={styles.gripSpace} />
                <Text style={styles.number}>–</Text>
                <Text style={styles.name}>{t('none')}</Text>
                <CheckCircle checked={noneSelected} quiet />
            </Pressable>

            <TouchableOpacity onPress={addSection} style={styles.addButton} activeOpacity={0.7} testID="section-add">
                <PlusIcon color={colors.primaryText} size={16} strokeWidth={2.5} />
                <Text style={styles.addText}>{t('addSection')}</Text>
            </TouchableOpacity>

            {/* ConfirmModal rather than an Alert, so the confirmation also works on web. */}
            <ConfirmModal
                visible={sectionToDelete !== null}
                danger
                icon={<TrashIcon color={colors.errorText} size={24} />}
                confirmText={t('common:delete')}
                title={t('deleteSection')}
                message={t('deleteSectionMessage', {
                    name: sectionToDelete === null ? '' : sectionNames[sectionToDelete] || placeholderFor(sectionToDelete),
                })}
                onConfirm={confirmDelete}
                onCancel={() => setSectionToDelete(null)}
            />
        </View>
    );
};

// The grip's width, kept free on the "none" row so its texts line up with the sections'.
const GRIP_SPACE = 18;

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { gap: 10 },
    hint: { ...TEXT.secondary, color: colors.textSecondary, marginBottom: 4 },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderRadius: LIST_ITEM_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceLight,
    },
    selectedRow: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    rowButton: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
    gripSpace: { width: GRIP_SPACE },
    number: { fontFamily: FONT_FAMILY.body800, fontSize: 14, color: colors.textSecondary, minWidth: 18, textAlign: 'center' },
    name: { ...TEXT.listItem, flex: 1, color: colors.text },
    nameInput: { paddingVertical: 0 },
    iconButton: { padding: 4, zIndex: 10 },
    pickedUp: { borderColor: colors.primary, shadowColor: colors.text, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 4,
        paddingVertical: 16,
        borderRadius: LIST_ITEM_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        borderStyle: 'dashed',
        borderColor: colors.edge,
    },
    addText: { ...TEXT.link, color: colors.primaryText },
});

export default StoreSectionPicker;
