/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import ActivityDay from '@features/dashboard/ActivityCard/ActivityDay';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import SheetHeader from '@shared/SheetHeader';
import type { TodaysActivity } from '@shared/useGoalProfile';
import strings from './ActivitySheet.i18n';

/** Props of {@link ActivitySheet}. */
export interface ActivitySheetProps {
    visible: boolean;
    activity: TodaysActivity | null;
    /** Today's kcal target. */
    target: number;
    /** Whether the training card says what kind of day it is. */
    onlyExtras: boolean;
    /** Opens the profile, where the usual day is set. */
    onOpenProfile: () => void;
    onClose: () => void;
}

/**
 * All of today's activity hours to change (#420), from the activity card or its tile. Each tap is saved at once.
 * @param props - Component props, see {@link ActivitySheetProps}
 * @returns The sheet
 */
const ActivitySheet = ({ visible, activity, target, onlyExtras, onOpenProfile, onClose }: ActivitySheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);

    return (
        <BottomSheet visible={visible} onClose={onClose} testID="activity-sheet">
            <SheetHeader title={t('title')} onClose={onClose} closeTestID="activity-sheet-close" />
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
                {activity ? <ActivityDay activity={activity} target={target} onlyExtras={onlyExtras} testIDPrefix="sheet" /> : null}
                <Text style={styles.hint}>{t('balance')}</Text>
                <Button title={t('usualDay')} onPress={onOpenProfile} variant="secondary" compact testID="activity-usual-day" />
            </ScrollView>
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    scroll: {
        flexShrink: 1,
    },
    content: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 8,
        paddingBottom: 16,
        gap: 12,
    },
    hint: {
        ...TEXT.label,
        color: colors.textMuted,
    },
});

export default ActivitySheet;
