/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { formatLitres } from '@core/utils/water';
import type { SaunaState } from '@features/dashboard/useSauna';
import SaunaSteppers from './SaunaSteppers';
import strings from './SaunaCard.i18n';

/** Props of {@link SaunaDay}. */
export interface SaunaDayProps {
    sauna: SaunaState;
    testIDPrefix: string;
}

/**
 * Today's sauna to switch on and change (#433), on the card and in its sheet: the time, the
 * temperature and how much more to drink for it.
 * @param props - Component props, see {@link SaunaDayProps}
 * @returns The controls
 */
const SaunaDay = ({ sauna, testIDPrefix }: SaunaDayProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);

    return (
        <View>
            <View style={styles.row}>
                <Text style={styles.label}>{t('today')}</Text>
                <Switch
                    value={sauna.isOn}
                    onValueChange={sauna.toggle}
                    trackColor={{ false: colors.switchTrack, true: colors.primary }}
                    thumbColor={colors.switchThumb}
                    {...{ activeThumbColor: colors.switchThumb }}
                    accessibilityLabel={t('today')}
                    testID={`${testIDPrefix}-on`}
                />
            </View>
            {sauna.isOn ? (
                <>
                    <SaunaSteppers session={sauna.session} onChange={sauna.change} testIDPrefix={testIDPrefix} />
                    <Text style={styles.drink} testID={`${testIDPrefix}-drink`}>{t('drink', { litres: formatLitres(sauna.extraGlasses, language) })}</Text>
                </>
            ) : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: MIN_TOUCH_TARGET,
    },
    label: {
        ...TEXT.listItem,
        flex: 1,
        color: colors.text,
    },
    drink: {
        ...TEXT.label,
        marginTop: 6,
        color: colors.primaryText,
    },
});

export default SaunaDay;
