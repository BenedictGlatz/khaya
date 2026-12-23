/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { REST_EXTENSION_SECONDS } from '@core/constants';
import { playSound } from '@core/sound';
import { formatRest } from '@core/training';
import Button from '@shared/Button';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { PAGE_PADDING } from '@theme/surfaces';
import strings from './RestBar.i18n';

const TICK_MS = 250;

const secondsUntil = (time: number): number => Math.max(0, Math.ceil((time - Date.now()) / 1000));

/** Props of {@link RestBar}. */
export interface RestBarProps {
    /** When the rest is over, in milliseconds. */
    endsAt: number;
    onExtend: () => void;
    /** Ends the rest early, or puts the bar away once it is over. */
    onClose: () => void;
}

/**
 * The rest after a set, counting down, with buttons to extend and to end it. A sound tells when it is over
 * while the app is open.
 * @param props - Component props, see {@link RestBarProps}
 * @returns The bar
 */
const RestBar = ({ endsAt, onExtend, onClose }: RestBarProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const [left, setLeft] = useState(() => secondsUntil(endsAt));
    const isOver = left === 0;

    useEffect(() => {
        let before = secondsUntil(endsAt);
        const timer = setInterval(() => {
            const now = secondsUntil(endsAt);
            setLeft(now);
            if (before > 0 && now === 0) playSound('phase');
            before = now;
        }, TICK_MS);
        return () => clearInterval(timer);
    }, [endsAt]);

    return (
        <View style={styles.bar} testID="rest-bar">
            <View style={styles.text}>
                <Text style={styles.label}>{isOver ? t('over') : t('rest')}</Text>
                <Text style={styles.time} testID="rest-left">{formatRest(left)}</Text>
            </View>
            {isOver ? null : <Button compact haptic variant="secondary" title={t('extend', { seconds: REST_EXTENSION_SECONDS })} onPress={onExtend} testID="rest-extend" />}
            <Button compact variant="secondary" title={isOver ? t('common:ok') : t('skip')} onPress={onClose} testID="rest-close" />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: PAGE_PADDING, paddingVertical: 10, backgroundColor: colors.background },
    text: { flex: 1 },
    label: { ...TEXT.label, color: colors.textSecondary },
    time: { fontFamily: FONT_FAMILY.display700, fontSize: 26, color: colors.primaryText },
});

export default RestBar;
