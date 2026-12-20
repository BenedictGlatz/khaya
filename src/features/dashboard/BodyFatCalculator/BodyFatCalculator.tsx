/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { loadUserProfile } from '@core/storage';
import type { BodyFatSource } from '@core/storage/types';
import { SKINFOLD_SITES, calculateAge, jacksonPollockBodyFat, navyBodyFat } from '@core/calculations';
import type { Gender, SkinfoldMethod, SkinfoldSite } from '@core/calculations';
import { createLogger } from '@core/logger';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import InputField from '@shared/InputField';
import SegmentedControl from '@shared/SegmentedControl';
import strings from './BodyFatCalculator.i18n';

const logger = createLogger('BodyFatCalculator');

/** How the body fat is measured: a tape, or a caliper on three or seven sites. */
type Method = 'tape' | SkinfoldMethod;
const METHODS: readonly Method[] = ['tape', 'threeSites', 'sevenSites'];
type TapeField = 'height' | 'neck' | 'waist' | 'hip';

/** Props of {@link BodyFatCalculator}. */
export interface BodyFatCalculatorProps {
    visible: boolean;
    /** Takes the result: the body fat in % and how it was measured. */
    onApply: (percent: number, source: BodyFatSource) => void;
    onClose: () => void;
}

// A typed measurement: a comma counts as the decimal mark; NaN while the field holds none.
const readMeasurement = (text: string | undefined): number => (text ? Number(text.trim().replace(',', '.')) : Number.NaN);

/**
 * Works out the body fat from measurements (#319): the US Navy formula from a
 * tape measure, or Jackson–Pollock from three or seven skinfolds. Gender,
 * height and age come from the profile; the result shows as the fields fill.
 * @param props - Component props, see {@link BodyFatCalculatorProps}
 * @returns The sheet
 */
const BodyFatCalculator = ({ visible, onApply, onClose }: BodyFatCalculatorProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const [method, setMethod] = useState<Method>('tape');
    const [texts, setTexts] = useState<Record<string, string>>({});
    const [gender, setGender] = useState<Gender>('M');
    const [age, setAge] = useState(0);

    // Gender, age and height come from the profile, once.
    useEffect(() => {
        let isActive = true;
        loadUserProfile()
            .then(profile => {
                if (!isActive || !profile) return;
                setGender(profile.gender === 'F' ? 'F' : 'M');
                setAge(calculateAge(profile.birthday));
                if (profile.height) setTexts(current => ({ height: String(profile.height), ...current }));
            })
            .catch(error => logger.error('Failed to load the profile:', error));
        return () => {
            isActive = false;
        };
    }, []);

    const setField = (field: string) => (text: string): void => setTexts(current => ({ ...current, [field]: text }));

    // The fields of the chosen method, and its result while every field holds a number.
    let fields: { key: TapeField | SkinfoldSite; unit: string }[];
    let percent: number | null;
    if (method === 'tape') {
        const tapeFields: TapeField[] = gender === 'F' ? ['height', 'neck', 'waist', 'hip'] : ['height', 'neck', 'waist'];
        fields = tapeFields.map(key => ({ key, unit: 'cm' }));
        percent = navyBodyFat({
            height: readMeasurement(texts.height),
            neck: readMeasurement(texts.neck),
            waist: readMeasurement(texts.waist),
            hip: readMeasurement(texts.hip),
        }, gender);
    } else {
        const sites = SKINFOLD_SITES[method][gender];
        fields = sites.map(key => ({ key, unit: 'mm' }));
        const skinfolds: Partial<Record<SkinfoldSite, number>> = {};
        for (const site of sites) skinfolds[site] = readMeasurement(texts[site]);
        percent = jacksonPollockBodyFat(skinfolds, method, gender, age);
    }

    let status: string;
    if (percent !== null) {
        status = t('result', { percent: percent.toLocaleString(language, { maximumFractionDigits: 1 }) });
    } else if (method !== 'tape' && age <= 0) {
        status = t('noAge');
    } else {
        status = t('incomplete');
    }

    return (
        <BottomSheet visible={visible} onClose={onClose} avoidKeyboard testID="body-fat-calculator">
            {/* The seven skinfolds may not fit: the fields scroll, the result and the button stay. */}
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <Text style={styles.title}>{t('title')}</Text>
                <SegmentedControl
                    options={METHODS.map(value => ({ value, label: t(value), testID: `body-fat-method-${value}` }))}
                    selected={method}
                    onSelect={setMethod}
                    stretch
                />
                <Text style={styles.hint}>
                    {method === 'tape' ? t('tapeHint', { hip: gender === 'F' ? t('hipHint') : '' }) : t('caliperHint')}
                </Text>
                <View style={styles.fields}>
                    {fields.map(({ key, unit }) => (
                        <InputField
                            key={key}
                            label={t(key)}
                            value={texts[key] ?? ''}
                            onChangeText={setField(key)}
                            keyboardType="decimal-pad"
                            suffix={unit}
                            style={styles.field}
                            testID={`body-fat-${key}`}
                        />
                    ))}
                </View>
            </ScrollView>
            <View style={styles.footer}>
                <Text style={[styles.status, percent !== null && styles.result]} testID="body-fat-result">{status}</Text>
                <Button
                    title={t('apply')}
                    disabled={percent === null}
                    onPress={() => {
                        if (percent !== null) onApply(percent, method === 'tape' ? 'tape' : 'caliper');
                    }}
                    testID="body-fat-apply"
                />
            </View>
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    scroll: {
        flexShrink: 1,
    },
    content: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 16,
        gap: 12,
    },
    footer: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 12,
        gap: 12,
    },
    title: {
        ...TEXT.section,
        color: colors.text,
    },
    hint: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    fields: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: 12,
    },
    field: {
        flexBasis: '45%',
        flexGrow: 1,
    },
    status: {
        ...TEXT.secondary,
        color: colors.textSecondary,
        textAlign: 'center',
    },
    result: {
        ...TEXT.section,
        color: colors.primaryText,
    },
});

export default BodyFatCalculator;
