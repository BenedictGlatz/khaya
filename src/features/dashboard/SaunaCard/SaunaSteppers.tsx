/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { SAUNA_MINUTES, SAUNA_TEMPERATURE } from '@core/constants';
import type { SaunaSession } from '@core/utils/sauna';
import Stepper from '@shared/Stepper';
import strings from './SaunaCard.i18n';

/** Props of {@link SaunaSteppers}. */
export interface SaunaSteppersProps {
    session: SaunaSession;
    onChange: (session: SaunaSession) => void;
    testIDPrefix: string;
}

/**
 * The time and the temperature of a sauna session to step: today's on Start, the usual one in the settings.
 * @param props - Component props, see {@link SaunaSteppersProps}
 * @returns The two rows
 */
const SaunaSteppers = ({ session, onChange, testIDPrefix }: SaunaSteppersProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);

    const renderRow = (key: keyof SaunaSession, unit: string, limits: { min: number; max: number; step: number }): ReactElement => {
        const value = session[key];
        const stepTo = (next: number): void => onChange({ ...session, [key]: Math.min(limits.max, Math.max(limits.min, next)) });
        return (
            <View style={styles.row}>
                <Text style={styles.label}>{t(key)}</Text>
                <Stepper
                    value={String(value)}
                    unit={unit}
                    onDecrease={() => stepTo(value - limits.step)}
                    onIncrease={() => stepTo(value + limits.step)}
                    decreaseLabel={t('less', { what: t(key) })}
                    increaseLabel={t('more', { what: t(key) })}
                    canDecrease={value > limits.min}
                    canIncrease={value < limits.max}
                    testID={`${testIDPrefix}-${key}`}
                />
            </View>
        );
    };

    return (
        <View>
            {renderRow('minutes', 'min', SAUNA_MINUTES)}
            {renderRow('temperature', '°C', SAUNA_TEMPERATURE)}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 4,
    },
    label: {
        ...TEXT.listItem,
        flex: 1,
        color: colors.text,
    },
});

export default SaunaSteppers;
