import React, { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, View, Text, StyleSheet, TouchableOpacity, TextInput, Pressable } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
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
import strings from './StoreSectionPicker.i18n';

// Badge and bin on a selected (primary-filled) row: a darkened tint of the fill.
const SELECTED_BADGE_TINT = 'rgba(0,0,0,0.2)';
const SELECTED_ICON_TINT = 'rgba(0,0,0,0.5)';
const SELECTED_PLACEHOLDER_TINT = 'rgba(0,0,0,0.4)';
const DELETE_HIT_SLOP = { top: 20, bottom: 20, left: 20, right: 20 };

/** Props of {@link StoreSectionPicker}. */
export interface StoreSectionPickerProps {
    /** The selected section key, '' for none. */
    selected: string;
    onSelect: (sectionKey: string) => void;
    /** Told when a section is picked up and put down, so the form can stop scrolling meanwhile. */
    onDragChange?: (dragging: boolean) => void;
}

/**
 * The store sections to file an ingredient under: tap one to pick it, or none;
 * tap a name to rename it in place; hold a tile and drag it to put the sections
 * in the store's order; add or delete sections. Section names are shared by all
 * ingredients and saved as they are typed.
 * @param props - Component props, see {@link StoreSectionPickerProps}
 * @returns The section list
 */
const StoreSectionPicker = ({ selected, onSelect, onDragChange }: StoreSectionPickerProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const [sectionNames, setSectionNames] = useState<SectionNames>({});
    // The section waiting for the user to confirm its deletion.
    const [sectionToDelete, setSectionToDelete] = useState<string | null>(null);
    // The section whose name is being typed, or null.
    const [editingKey, setEditingKey] = useState<string | null>(null);

    useEffect(() => {
        loadSectionNames().then(setSectionNames);
    }, []);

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
            <Text style={[styles.title, { color: colors.text }]}>{t('title')}</Text>
            <Text style={[styles.hint, { color: colors.textSecondary }]}>{t('hint')}</Text>

            <TouchableOpacity
                onPress={() => onSelect('')}
                activeOpacity={0.8}
                style={[styles.sectionRow, { backgroundColor: noneSelected ? colors.primary : colors.surface }]}
            >
                <View style={[styles.numberBadge, { backgroundColor: noneSelected ? SELECTED_BADGE_TINT : colors.background }]}>
                    <Text style={[styles.numberText, { color: noneSelected ? colors.background : colors.textSecondary }]}>—</Text>
                </View>
                <Text style={[styles.noneLabel, { color: noneSelected ? colors.background : colors.textSecondary }]}>
                    {t('none')}
                </Text>
            </TouchableOpacity>

            {sectionKeys.map((key, index) => {
                const isSelected = selected === key;
                const isPickedUp = drag.draggedIndex === index;
                const textColor = isSelected ? colors.background : colors.text;
                return (
                    <Animated.View
                        key={key}
                        testID={`section-row-${key}`}
                        onLayout={drag.rowLayout(index)}
                        style={[
                            styles.sectionRow,
                            { backgroundColor: isSelected ? colors.primary : colors.surface },
                            drag.rowMotion(index),
                            isPickedUp ? [styles.pickedUp, { borderColor: colors.primary, shadowColor: colors.text }] : null,
                        ]}
                    >
                        {/* The whole tile: a tap selects the section, a long press picks it up to drag. */}
                        <Pressable
                            style={styles.sectionButton}
                            onPress={() => onSelect(key)}
                            onLongPress={() => pickUp(index)}
                            onPressIn={drag.pressIn}
                            onPressOut={drag.release}
                            delayLongPress={DRAG_LONG_PRESS_MS}
                        >
                            <View style={[styles.numberBadge, { backgroundColor: isSelected ? SELECTED_BADGE_TINT : colors.background }]}>
                                <Text selectable={false} style={[styles.numberText, { color: isSelected ? colors.background : colors.textSecondary }]}>
                                    {key}
                                </Text>
                            </View>
                            {editingKey === key ? (
                                <TextInput
                                    style={[styles.sectionName, styles.sectionNameInput, { color: textColor }]}
                                    value={sectionNames[key] ?? ''}
                                    onChangeText={name => renameSection(key, name)}
                                    placeholder={placeholderFor(key)}
                                    placeholderTextColor={isSelected ? SELECTED_PLACEHOLDER_TINT : colors.textSecondary}
                                    onBlur={endEditing}
                                    onSubmitEditing={() => setEditingKey(null)}
                                    editable={!isPickedUp}
                                    returnKeyType="done"
                                    autoFocus
                                    testID={`section-name-input-${key}`}
                                />
                            ) : (
                                // A tap on the name renames the section; a long press picks it up like the tile.
                                <Pressable
                                    style={styles.sectionNameButton}
                                    onPress={() => {
                                        onSelect(key);
                                        setEditingKey(key);
                                    }}
                                    onLongPress={() => pickUp(index)}
                                    onPressIn={drag.pressIn}
                                    onPressOut={drag.release}
                                    delayLongPress={DRAG_LONG_PRESS_MS}
                                    accessibilityRole="button"
                                    accessibilityLabel={t('renameSection')}
                                    testID={`section-name-${key}`}
                                >
                                    <Text selectable={false} numberOfLines={1} style={[styles.sectionName, { color: textColor }]}>
                                        {sectionNames[key] || placeholderFor(key)}
                                    </Text>
                                </Pressable>
                            )}
                            <View accessibilityLabel={t('moveSection')}>
                                <GripIcon color={isSelected ? SELECTED_ICON_TINT : colors.textSecondary} size={18} />
                            </View>
                        </Pressable>

                        {/* A separate touchable, so a tap on the bin never selects the row. */}
                        <TouchableOpacity
                            onPress={() => setSectionToDelete(key)}
                            hitSlop={DELETE_HIT_SLOP}
                            style={styles.deleteBtn}
                            accessibilityRole="button"
                            accessibilityLabel={t('deleteSection')}
                        >
                            <TrashIcon color={isSelected ? SELECTED_ICON_TINT : colors.textSecondary} size={16} />
                        </TouchableOpacity>
                    </Animated.View>
                );
            })}

            <TouchableOpacity onPress={addSection} style={[styles.addSectionBtn, { borderColor: colors.primary }]} activeOpacity={0.7}>
                <PlusIcon color={colors.primaryText} size={16} strokeWidth={2.5} />
                <Text style={[styles.addSectionText, { color: colors.primaryText }]}>{t('addSection')}</Text>
            </TouchableOpacity>

            {/* ConfirmModal rather than an Alert, so the confirmation also works on web. */}
            <ConfirmModal
                visible={sectionToDelete !== null}
                danger
                icon={<TrashIcon color={colors.error} size={24} />}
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

const styles = StyleSheet.create({
    container: { marginTop: 24, marginBottom: 32 },
    title: { ...TEXT.section, marginBottom: 4 },
    hint: { fontFamily: FONT_FAMILY.body600, fontSize: 12, marginBottom: 12 },
    sectionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 10,
        marginBottom: 6,
        paddingVertical: 10,
        paddingHorizontal: 12,
        gap: 12,
    },
    sectionButton: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
    numberBadge: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        flexShrink: 0,
    },
    numberText: { fontFamily: FONT_FAMILY.body800, fontSize: 13 },
    noneLabel: { flex: 1, fontFamily: FONT_FAMILY.body600, fontSize: 14, fontStyle: 'italic' },
    sectionNameButton: { flex: 1, paddingVertical: 4 },
    sectionName: { fontFamily: FONT_FAMILY.body700, fontSize: 14 },
    sectionNameInput: { flex: 1, paddingVertical: 4 },
    deleteBtn: { padding: 6, zIndex: 10 },
    pickedUp: { borderWidth: 2, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 },
    addSectionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 6,
        paddingVertical: 10,
        borderRadius: 10,
        borderWidth: 1.5,
        borderStyle: 'dashed',
    },
    addSectionText: { fontFamily: FONT_FAMILY.body700, fontSize: 14 },
});

export default StoreSectionPicker;
