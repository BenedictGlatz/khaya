/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { ASSISTANT_ROOM } from '@features/assistant/assistantRoom';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import type { RootScreenProps } from '@navigation/types';
import type { WeightEntry } from '@core/storage/types';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { confirmAlert } from '@core/utils/confirmAlert';
import { formatDayMonthYear, fromLocalISODate, MONTH_KEYS, toLocalISODate } from '@core/utils/dates';
import ScreenHeader from '@shared/ScreenHeader';
import BackButton from '@shared/BackButton';
import Button from '@shared/Button';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import EmptyState from '@shared/EmptyState';
import DatePickerModal from '@shared/DatePickerModal';
import BottomBarSpace from '@shared/BottomBarSpace';
import TopFade from '@shared/TopFade';
import { PlusIcon } from '@shared/icons';
import WeighInRow from '@features/dashboard/WeighInRow';
import WeighInSheet from '@features/dashboard/WeighInSheet';
import BodyFatCalculator from '@features/dashboard/BodyFatCalculator';
import WeightInputModal from '@features/dashboard/WeightInputModal';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING, SECTION_GAP } from '@theme/surfaces';
import { useWeightLog } from './useWeightLog';
import strings from './WeightLogScreen.i18n';

/** Which dialog is open: logging a new weight, correcting one, or its date. */
type OpenDialog = 'add' | 'edit' | 'date' | 'bodyFat' | null;

/**
 * The weight page (#259), opened from the weight card on Start: every
 * weigh-in by month, newest first, each with where it came from, to correct
 * or delete; and a button to log a new one.
 * @param props - Screen props from the navigator
 * @returns The page
 */
const WeightLogScreen = ({ navigation }: RootScreenProps<'WeightLog'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const log = useWeightLog();
    const [openDialog, setOpenDialog] = useState<OpenDialog>(null);

    const formatWeight = (weight: number): string =>
        weight.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

    const askToDelete = (entry: WeightEntry): void => {
        const date = formatDayMonthYear(fromLocalISODate(entry.date));
        confirmAlert(
            t('deleteTitle'),
            t('deleteMessage', { date, weight: formatWeight(entry.weight) }),
            () => {
                setOpenDialog(null);
                void log.remove(entry.date);
            },
            undefined,
            { icon: 'trash' },
        );
    };

    const edit = (entry: WeightEntry): void => {
        log.startEdit(entry);
        setOpenDialog('edit');
    };

    const closeEdit = (): void => {
        log.cancelEdit();
        setOpenDialog(null);
    };

    const saveEdit = async (): Promise<void> => {
        if (await log.saveEdit()) setOpenDialog(null);
    };

    const monthTitle = (month: string): string => {
        const monthKey = MONTH_KEYS[Number(month.slice(5, 7)) - 1] ?? 'jan';
        return `${t(`common:monthLong_${monthKey}`)} ${month.slice(0, 4)}`;
    };

    const draft = log.draft;
    const subtitle = log.lastEntry ? t('subtitle', { count: log.count, weight: formatWeight(log.lastEntry.weight) }) : undefined;

    return (
        <SafeAreaView edges={TAB_SCREEN_EDGES} testID="screen-weight-log" style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <View style={styles.header}>
                <ScreenHeader
                    title={t('title')}
                    subtitle={subtitle}
                    leading={<BackButton onPress={() => navigation.goBack()} testID="weight-log-back" />}
                />
            </View>

            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <Button
                    title={t('add')}
                    icon={<PlusIcon color={colors.onPrimary} size={22} strokeWidth={2.6} />}
                    onPress={() => {
                        setOpenDialog('add');
                        void log.refresh();
                    }}
                    testID="weight-log-add"
                />

                {log.months.map(group => (
                    <View key={group.month} testID={`weight-log-month-${group.month}`}>
                        <SectionHeader title={monthTitle(group.month)} />
                        <Card style={styles.card}>
                            {group.entries.map((entry, index) => (
                                <WeighInRow
                                    key={entry.date}
                                    entry={entry}
                                    divided={index > 0}
                                    onEdit={() => edit(entry)}
                                    onDelete={() => askToDelete(entry)}
                                />
                            ))}
                        </Card>
                    </View>
                ))}

                {log.count === 0 ? (
                    <EmptyState title={t('emptyTitle')} message={t('empty')} />
                ) : (
                    <Text style={styles.footnote}>{t('footnote')}</Text>
                )}
            </ScrollView>
            <BottomBarSpace />

            <WeightInputModal
                visible={openDialog === 'add'}
                todayWeight={log.todayWeight}
                lastEntry={log.lastEntry}
                onClose={() => setOpenDialog(null)}
                onSave={(date, weight) => { void log.add(date, weight); }}
            />

            {draft ? (
                <>
                    <WeighInSheet
                        visible={openDialog === 'edit'}
                        date={draft.date}
                        weightText={draft.weightText}
                        onChangeWeight={log.setDraftWeight}
                        source={draft.source}
                        invalidWeight={log.invalidWeight}
                        bodyFatText={draft.bodyFatText}
                        onChangeBodyFat={log.setDraftBodyFat}
                        invalidBodyFat={log.invalidBodyFat}
                        onCalculateBodyFat={() => setOpenDialog('bodyFat')}
                        onPickDate={() => setOpenDialog('date')}
                        onDelete={() => askToDelete(draft.original)}
                        onSave={() => { void saveEdit(); }}
                        onClose={closeEdit}
                    />
                    {/* Opens in the sheet's place (web has no Modal over a Modal), then back to it. */}
                    <DatePickerModal
                        visible={openDialog === 'date'}
                        title={t('pickDate')}
                        selectedDate={fromLocalISODate(draft.date)}
                        onConfirm={date => {
                            log.setDraftDate(toLocalISODate(date));
                            setOpenDialog('edit');
                        }}
                        onClose={() => setOpenDialog('edit')}
                    />
                    {/* Also opens in the sheet's place, and hands its result back to it. */}
                    <BodyFatCalculator
                        visible={openDialog === 'bodyFat'}
                        onApply={(percent, source) => {
                            log.setDraftMeasuredBodyFat(percent, source);
                            setOpenDialog('edit');
                        }}
                        onClose={() => setOpenDialog('edit')}
                    />
                </>
            ) : null}

            <TopFade />
        </SafeAreaView>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: {
        flex: 1,
        paddingTop: TOP_FADE_HEIGHT,
        backgroundColor: colors.background,
    },
    header: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 16,
        paddingBottom: 16,
    },
    scroll: {
        flex: 1,
    },
    content: {
        paddingHorizontal: PAGE_PADDING,
        paddingBottom: 40 + ASSISTANT_ROOM,
        gap: SECTION_GAP,
    },
    card: {
        paddingVertical: 0,
    },
    footnote: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
});

export default WeightLogScreen;
