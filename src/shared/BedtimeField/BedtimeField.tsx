import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { loadBedtime, saveBedtime } from '@core/storage';
import { parseSleepTime } from '@core/utils/sleep';
import { useTranslations } from '@i18n/useTranslations';
import InputField from '@shared/InputField';
import SettingHint from '@shared/SettingHint';
import StudyNote from '@shared/StudyNote';
import { useTheme } from '@theme/ThemeContext';
import { TEXT } from '@theme/typography';
import strings from './BedtimeField.i18n';

/**
 * When the user usually goes to bed (#566): one time for all days, as a steady rhythm matters most, and a line that says so. A
 * passive sleep card takes it for a night without times. It saves itself; an empty field means none.
 * @returns The field
 */
const BedtimeField = (): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const [text, setText] = useState('');
    useEffect(() => {
        let active = true;
        void loadBedtime().then(stored => {
            if (active && stored) setText(stored);
        });
        return () => { active = false; };
    }, []);
    const time = parseSleepTime(text);
    const isEmpty = text.trim() === '';
    const change = (next: string): void => {
        setText(next);
        const read = parseSleepTime(next);
        if (read || next.trim() === '') void saveBedtime(read);
    };
    return (
        <View>
            <InputField
                label={t('label')}
                value={text}
                onChangeText={change}
                placeholder="23:00"
                keyboardType="number-pad"
                selectTextOnFocus
                // While the first digits are typed it is no mistake yet.
                error={isEmpty || time || text.trim().length < 3 ? undefined : t('invalid')}
                testID="bedtime"
            />
            <SettingHint style={[styles.hint, { color: colors.textMuted }]}>{t('hint')}</SettingHint>
            <StudyNote topic="bedtime" style={styles.study} />
        </View>
    );
};

const styles = StyleSheet.create({
    hint: {
        ...TEXT.label,
        marginLeft: 4,
    },
    study: {
        marginTop: 8,
    },
});

export default BedtimeField;
