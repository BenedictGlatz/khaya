/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import type { Workout } from '@core/training';
import { confirmAlert } from '@core/utils/confirmAlert';
import { formatDayMonthYear, fromLocalISODate } from '@core/utils/dates';
import BackButton from '@shared/BackButton';
import PageSheet from '@shared/PageSheet';
import ScreenHeader from '@shared/ScreenHeader';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_GAP, PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import PastWorkoutCard from '../PastWorkoutCard';
import strings from './WorkoutLogSheet.i18n';

/** Props of {@link WorkoutLogSheet}. */
export interface WorkoutLogSheetProps {
    visible: boolean;
    /** The workouts that are over, the latest first. */
    workouts: Workout[];
    /** The workout whose sets are shown, or null. */
    openId: string | null;
    onOpen: (id: string | null) => void;
    onDelete: (id: string) => void;
    onClose: () => void;
}

/**
 * Every past workout, the latest first; a tap shows its sets, where it can also be deleted.
 * @param props - Component props, see {@link WorkoutLogSheetProps}
 * @returns The sheet
 */
const WorkoutLogSheet = ({ visible, workouts, openId, onOpen, onDelete, onClose }: WorkoutLogSheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);

    const askToDelete = (workout: Workout): void => confirmAlert(
        t('deleteTitle'),
        t('deleteMessage', { name: workout.dayName, date: formatDayMonthYear(fromLocalISODate(workout.date)) }),
        () => onDelete(workout.id), undefined, { icon: 'trash' },
    );

    return (
        <PageSheet visible={visible} onClose={onClose}>
            <View style={styles.container} testID="workout-log">
                <View style={styles.header}>
                    <ScreenHeader title={t('title')} leading={<BackButton onPress={onClose} testID="workout-log-close" />} />
                </View>
                <FlatList
                    data={workouts}
                    extraData={openId}
                    keyExtractor={workout => workout.id}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={<Text style={styles.empty}>{t('empty')}</Text>}
                    renderItem={({ item, index }) => (
                        <PastWorkoutCard
                            workout={item}
                            open={item.id === openId}
                            onPress={() => onOpen(item.id === openId ? null : item.id)}
                            onDelete={() => askToDelete(item)}
                            testID={`workout-log-${index + 1}`}
                        />
                    )}
                />
            </View>
        </PageSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: 12 },
    list: { paddingHorizontal: PAGE_PADDING, paddingBottom: 40, gap: LIST_ITEM_GAP },
    empty: { ...TEXT.secondary, color: colors.textMuted },
});

export default WorkoutLogSheet;
