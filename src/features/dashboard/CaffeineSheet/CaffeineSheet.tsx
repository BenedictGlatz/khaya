/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET, PAGE_PADDING, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { CAFFEINE_DRINKS, formatClockTime, parseCaffeineMg, parsePastClockTime } from '@core/calculations';
import type { CaffeineDrink, CaffeineIntake } from '@core/calculations';
import { MAX_CAFFEINE_INTAKE_MG } from '@core/constants';
import { playSound } from '@core/sound';
import { toLocalISODate } from '@core/utils/dates';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import IconButton from '@shared/IconButton';
import InputField from '@shared/InputField';
import SheetHeader from '@shared/SheetHeader';
import { TrashIcon } from '@shared/icons';
import { useMomentLabel } from '@features/dashboard/useMomentLabel';
import strings from './CaffeineSheet.i18n';

const TRASH_SIZE = 18;

/** Props of {@link CaffeineSheet}. */
export interface CaffeineSheetProps {
    visible: boolean;
    /** What was logged lately, the latest first. */
    intakes: readonly CaffeineIntake[];
    onAdd: (at: Date, mg: number, drink?: CaffeineDrink) => void;
    onRemove: (intake: CaffeineIntake) => void;
    onClose: () => void;
}

/**
 * The sheet to log caffeine (#332): the time, now at first, then a tap on a
 * drink or an amount of one's own, which logs it and closes the sheet. Below,
 * the last entries can be deleted.
 * @param props - Component props, see {@link CaffeineSheetProps}
 * @returns The sheet
 */
const CaffeineSheet = ({ visible, intakes, onAdd, onRemove, onClose }: CaffeineSheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const momentLabel = useMomentLabel();
    const [timeText, setTimeText] = useState('');
    const [amountText, setAmountText] = useState('');
    const [amountInvalid, setAmountInvalid] = useState(false);

    // Each opening starts afresh with the current time.
    const [wasVisible, setWasVisible] = useState(false);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) {
            setTimeText(formatClockTime(new Date()));
            setAmountText('');
            setAmountInvalid(false);
        }
    }

    const now = new Date();
    const takenAt = parsePastClockTime(timeText, now);
    const isYesterday = takenAt !== null && toLocalISODate(takenAt) !== toLocalISODate(now);

    const log = (mg: number, drink?: CaffeineDrink): void => {
        // Without a readable time nothing is logged; the field says so.
        if (!takenAt) return;
        onAdd(takenAt, mg, drink);
        playSound('sip');
        onClose();
    };
    const logOwnAmount = (): void => {
        const mg = parseCaffeineMg(amountText);
        setAmountInvalid(mg === null);
        if (mg !== null) log(mg);
    };

    return (
        <BottomSheet visible={visible} onClose={onClose} avoidKeyboard testID="caffeine-sheet">
            <SheetHeader title={t('title')} onClose={onClose} closeTestID="caffeine-close" />
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <InputField
                    label={t('time')}
                    value={timeText}
                    onChangeText={setTimeText}
                    keyboardType="number-pad"
                    selectTextOnFocus
                    suffix={isYesterday ? t('yesterday') : undefined}
                    error={takenAt ? undefined : t('invalidTime')}
                    testID="caffeine-time"
                />

                <Text style={styles.label}>{t('drinks')}</Text>
                <View style={styles.drinks}>
                    {CAFFEINE_DRINKS.map(({ key, mg }) => (
                        <TouchableOpacity
                            key={key}
                            style={styles.drink}
                            onPress={withTapFeedback(() => log(mg, key))}
                            disabled={!takenAt}
                            accessibilityRole="button"
                            testID={`caffeine-drink-${key}`}
                        >
                            <Text style={styles.drinkName}>{t(key)}</Text>
                            <Text style={styles.drinkAmount}>{t('mg', { mg })}</Text>
                            {takenAt ? <HapticTap /> : null}
                        </TouchableOpacity>
                    ))}
                </View>

                <Text style={styles.label}>{t('custom')}</Text>
                <View style={styles.customRow}>
                    <InputField
                        value={amountText}
                        onChangeText={setAmountText}
                        keyboardType="number-pad"
                        suffix="mg"
                        accessibilityLabel={t('custom')}
                        error={amountInvalid ? t('invalidAmount', { max: MAX_CAFFEINE_INTAKE_MG }) : undefined}
                        style={styles.customField}
                        testID="caffeine-amount"
                    />
                    <Button title={t('common:add')} onPress={logOwnAmount} haptic disabled={!takenAt} testID="caffeine-add-amount" />
                </View>

                {intakes.length > 0 ? <Text style={styles.label}>{t('logged')}</Text> : null}
                {intakes.map(intake => {
                    const name = t(intake.drink ?? 'custom');
                    const time = momentLabel(new Date(intake.at));
                    return (
                        <View key={intake.id} style={styles.entry} testID="caffeine-entry">
                            <View style={styles.entryTexts}>
                                <Text style={styles.drinkName}>{name}</Text>
                                <Text style={styles.drinkAmount}>{`${time} · ${t('mg', { mg: intake.mg })}`}</Text>
                            </View>
                            <IconButton
                                onPress={() => onRemove(intake)}
                                accessibilityLabel={t('remove', { name, time })}
                                testID={`caffeine-remove-${intake.id}`}
                            >
                                <TrashIcon color={colors.errorText} size={TRASH_SIZE} />
                            </IconButton>
                        </View>
                    );
                })}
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
        paddingBottom: 8,
    },
    label: {
        ...TEXT.label,
        color: colors.textSecondary,
        marginTop: 12,
        marginBottom: 8,
    },
    // Two side by side.
    drinks: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    drink: {
        flexGrow: 1,
        flexBasis: '45%',
        minHeight: MIN_TOUCH_TARGET,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 16,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.line,
    },
    drinkName: {
        ...TEXT.listItem,
        color: colors.text,
    },
    drinkAmount: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    customRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
    },
    customField: {
        flex: 1,
    },
    entry: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 8,
        borderTopWidth: 1,
        borderTopColor: colors.line,
    },
    entryTexts: {
        flex: 1,
    },
});

export default CaffeineSheet;
