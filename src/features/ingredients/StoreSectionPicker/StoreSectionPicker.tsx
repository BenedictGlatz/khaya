import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { loadSectionNames, saveSectionNames, deleteSection, moveSection } from '@core/storage';
import type { SectionNames } from '@core/storage/types';
import ConfirmModal from '@shared/ConfirmModal';
import { GripIcon, PlusIcon, TrashIcon } from '@shared/icons';
import { dragOrder, useDragReorder } from '@shared/useDragReorder';
import { nextSectionKey, selectionAfterSectionDelete, sortSectionKeys } from '../ingredientForm';
import strings from './StoreSectionPicker.i18n';

// Badge and bin on a selected (primary-filled) row: a darkened tint of the fill.
const SELECTED_BADGE_TINT = 'rgba(0,0,0,0.2)';
const SELECTED_ICON_TINT = 'rgba(0,0,0,0.5)';
const SELECTED_PLACEHOLDER_TINT = 'rgba(0,0,0,0.4)';
const DELETE_HIT_SLOP = { top: 20, bottom: 20, left: 20, right: 20 };
// The handle is meant for dragging, so it picks the section up sooner than a long press elsewhere.
const DRAG_HANDLE_DELAY_MS = 250;

/** Props of {@link StoreSectionPicker}. */
export interface StoreSectionPickerProps {
    /** The selected section key, '' for none. */
    selected: string;
    onSelect: (sectionKey: string) => void;
    /** Told when a section is picked up and put down, so the form can stop scrolling meanwhile. */
    onDragChange?: (dragging: boolean) => void;
}

/**
 * The store sections to file an ingredient under: pick one, or none; rename
 * a section in place; add or delete sections. Section names are shared by all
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
    // store's order. Storage renumbers the sections and their ingredients, and the
    // selected section keeps its selection under its new number.
    const moveTo = async (fromIndex: number, toIndex: number): Promise<void> => {
        const fromKey = sectionKeys[fromIndex];
        if (fromKey === undefined) return;
        const moved = await moveSection(fromKey, toIndex);
        if (!moved) return;
        setSectionNames(moved);
        const selectedIndex = sectionKeys.indexOf(selected);
        if (selectedIndex !== -1) {
            onSelect(String(dragOrder(sectionKeys.length, fromIndex, toIndex).indexOf(selectedIndex) + 1));
        }
    };
    const drag = useDragReorder(sectionKeys.length, (fromIndex, toIndex) => { void moveTo(fromIndex, toIndex); });
    const isDragging = drag.draggedIndex !== null;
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

            {drag.order.map(index => {
                const key = sectionKeys[index] ?? '';
                const isSelected = selected === key;
                const isPickedUp = drag.draggedIndex === index;
                return (
                    <View
                        key={key}
                        testID={`section-row-${key}`}
                        onLayout={drag.rowLayout(index)}
                        style={[
                            styles.sectionRow,
                            { backgroundColor: isSelected ? colors.primary : colors.surface },
                            isPickedUp ? [styles.pickedUp, { borderColor: colors.primary }] : null,
                        ]}
                    >
                        <TouchableOpacity
                            style={styles.sectionButton}
                            onPress={() => onSelect(key)}
                            onLongPress={() => drag.start(index)}
                            onPressOut={drag.release}
                            activeOpacity={0.8}
                        >
                            <View style={[styles.numberBadge, { backgroundColor: isSelected ? SELECTED_BADGE_TINT : colors.background }]}>
                                <Text style={[styles.numberText, { color: isSelected ? colors.background : colors.textSecondary }]}>
                                    {key}
                                </Text>
                            </View>
                            <TextInput
                                style={[styles.sectionNameInput, { color: isSelected ? colors.background : colors.text }]}
                                value={sectionNames[key] ?? ''}
                                onChangeText={name => renameSection(key, name)}
                                placeholder={placeholderFor(key)}
                                placeholderTextColor={isSelected ? SELECTED_PLACEHOLDER_TINT : colors.textSecondary}
                                onFocus={() => onSelect(key)}
                            />
                        </TouchableOpacity>

                        {/* The handle to hold and drag; a long press anywhere outside the name does the same. */}
                        <TouchableOpacity
                            onLongPress={() => drag.start(index)}
                            onPressOut={drag.release}
                            delayLongPress={DRAG_HANDLE_DELAY_MS}
                            hitSlop={DELETE_HIT_SLOP}
                            style={styles.gripBtn}
                            accessibilityLabel={t('moveSection')}
                            testID={`section-grip-${key}`}
                        >
                            <GripIcon color={isSelected ? SELECTED_ICON_TINT : colors.textSecondary} size={18} />
                        </TouchableOpacity>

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
                    </View>
                );
            })}

            <TouchableOpacity onPress={addSection} style={[styles.addSectionBtn, { borderColor: colors.primary }]} activeOpacity={0.7}>
                <PlusIcon color={colors.primary} size={16} strokeWidth={2.5} />
                <Text style={[styles.addSectionText, { color: colors.primary }]}>{t('addSection')}</Text>
            </TouchableOpacity>

            {/* ConfirmModal rather than an Alert, so the confirmation also works on web. */}
            <ConfirmModal
                visible={sectionToDelete !== null}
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
    title: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
    hint: { fontSize: 12, marginBottom: 12 },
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
    numberText: { fontSize: 13, fontWeight: '700' },
    noneLabel: { flex: 1, fontSize: 14, fontWeight: '500', fontStyle: 'italic' },
    sectionNameInput: { flex: 1, fontSize: 14, fontWeight: '500', paddingVertical: 0 },
    deleteBtn: { padding: 6, zIndex: 10 },
    gripBtn: { padding: 6 },
    pickedUp: { borderWidth: 2, opacity: 0.9 },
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
    addSectionText: { fontSize: 14, fontWeight: '600' },
});

export default StoreSectionPicker;
