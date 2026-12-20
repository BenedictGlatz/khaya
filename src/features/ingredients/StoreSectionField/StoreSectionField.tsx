/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { FIELD_RADIUS, PAGE_PADDING, smallSurface } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { loadSectionNames } from '@core/storage';
import type { SectionNames } from '@core/storage/types';
import BottomSheet from '@shared/BottomSheet';
import SheetHeader from '@shared/SheetHeader';
import { ChevronRightIcon } from '@shared/icons';
import StoreSectionPicker from '@features/ingredients/StoreSectionPicker';
import strings from './StoreSectionField.i18n';

/** Props of {@link StoreSectionField}. */
export interface StoreSectionFieldProps {
    /** The selected section key, '' for none. */
    selected: string;
    onSelect: (sectionKey: string) => void;
}

/**
 * The ingredient's store section in its form (#243): a row naming the chosen section, which
 * opens the sheet of all sections to choose, rename, sort or add one.
 * @param props - Component props, see {@link StoreSectionFieldProps}
 * @returns The field and its sheet
 */
const StoreSectionField = ({ selected, onSelect }: StoreSectionFieldProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [open, setOpen] = useState(false);
    const [names, setNames] = useState<SectionNames>({});
    // While a section is dragged to another place, the sheet must not scroll under the finger.
    const [dragging, setDragging] = useState(false);

    // The names for the row; the sheet keeps them up to date while it is open.
    useEffect(() => {
        loadSectionNames().then(setNames);
    }, []);

    const shownName = selected === '' ? t('none') : names[selected] || t('sectionPlaceholder', { num: selected });

    return (
        <>
            <Pressable
                onPress={() => setOpen(true)}
                style={styles.field}
                accessibilityRole="button"
                accessibilityLabel={t('spoken', { name: shownName })}
                testID="ingredient-section-field"
            >
                <View style={styles.texts}>
                    <Text style={styles.label}>{t('title')}</Text>
                    <Text style={styles.value} numberOfLines={1}>{shownName}</Text>
                </View>
                <ChevronRightIcon color={colors.textSecondary} size={20} />
            </Pressable>

            <BottomSheet visible={open} onClose={() => setOpen(false)} avoidKeyboard testID="section-sheet">
                <SheetHeader title={t('title')} onClose={() => setOpen(false)} closeTestID="section-sheet-close" />
                <ScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" scrollEnabled={!dragging}>
                    <StoreSectionPicker selected={selected} onSelect={onSelect} onDragChange={setDragging} onNamesChange={setNames} />
                </ScrollView>
            </BottomSheet>
        </>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    field: {
        ...smallSurface(colors),
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        borderRadius: FIELD_RADIUS,
        paddingVertical: 10,
        paddingHorizontal: 18,
    },
    texts: {
        flex: 1,
    },
    label: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    value: {
        ...TEXT.listItem,
        color: colors.text,
    },
    scroll: {
        flexGrow: 0,
    },
    body: {
        paddingHorizontal: PAGE_PADDING,
        paddingBottom: 8,
    },
});

export default StoreSectionField;
