import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslations } from '@i18n/useTranslations';
import SegmentedControl from '@shared/SegmentedControl';
import type { PantryView } from '../pantryView';
import strings from './PantryHeader.i18n';

/** Props of {@link PantryHeader}. */
export interface PantryHeaderProps {
    /** The view it stands on. */
    view: PantryView;
    onSelectView: (view: PantryView) => void;
    /** On the shopping list's accent instead of the page's background. */
    onAccent?: boolean;
    /** The view's buttons, on the right. */
    children?: ReactNode;
}

/**
 * The top of both views of the pantry (#448): the switch between them, which stands in for the title,
 * and the view's own buttons. It is in the same place on both, so a finger can switch back and forth.
 * @param props - Component props, see {@link PantryHeaderProps}
 * @returns The header row
 */
const PantryHeader = ({ view, onSelectView, onAccent = false, children }: PantryHeaderProps): ReactElement => {
    const { t } = useTranslations(strings);
    return (
        <View style={styles.row}>
            <SegmentedControl<PantryView>
                options={[
                    { value: 'ingredients', label: t('ingredients'), testID: `pantry-${view}-to-ingredients` },
                    { value: 'shopping', label: t('shopping'), testID: `pantry-${view}-to-shopping` },
                ]}
                selected={view}
                onSelect={onSelectView}
                tone={onAccent ? 'onAccent' : 'accent'}
            />
            <View style={styles.actions}>{children}</View>
        </View>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        // As high as the switch, with or without buttons.
        minHeight: 46,
        gap: 10,
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
});

export default PantryHeader;
