/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { MICRONUTRIENTS, MICRONUTRIENT_KEYS } from '@core/constants/micronutrients';
import FormSection from '@shared/FormSection';
import InputField from '@shared/InputField';
import { ChevronDownIcon } from '@shared/icons';
import { typeMicronutrient } from '../ingredientForm';
import type { MicronutrientFields } from '../ingredientForm';
import strings from './MicronutrientFieldsCard.i18n';

/** Props of {@link MicronutrientFieldsCard}. */
export interface MicronutrientFieldsCardProps {
    /** The fields as typed; one that is missing is empty. */
    fields: MicronutrientFields;
    onChange: (fields: MicronutrientFields) => void;
}

/**
 * The vitamins and minerals of the ingredient form (#528): one line saying how many are
 * entered, which unfolds to a field for each. A value Claude estimated says so in its label
 * until the user types over it.
 * @param props - Component props, see {@link MicronutrientFieldsCardProps}
 * @returns The section
 */
const MicronutrientFieldsCard = ({ fields, onChange }: MicronutrientFieldsCardProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [isOpen, setIsOpen] = useState(false);

    const entered = Object.values(fields);
    const estimates = entered.filter(field => field.origin === 'estimate').length;
    const counts = { filled: entered.length, total: MICRONUTRIENT_KEYS.length, estimates };
    let summary = t('none');
    if (entered.length > 0) summary = t(estimates > 0 ? 'filledWithEstimates' : 'filled', counts);

    return (
        <FormSection title={t('title')}>
            <TouchableOpacity
                onPress={() => setIsOpen(!isOpen)}
                style={styles.toggle}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                testID="ingredient-micronutrients"
            >
                <Text style={styles.summary}>{summary}</Text>
                <View style={isOpen ? styles.arrowUp : null}>
                    <ChevronDownIcon color={colors.textSecondary} />
                </View>
            </TouchableOpacity>
            {isOpen ? (
                <>
                    <Text style={styles.hint}>{t('hint')}</Text>
                    <View style={styles.fields}>
                        {MICRONUTRIENT_KEYS.map(key => {
                            const field = fields[key];
                            const name = t(`common:micronutrient_${key}`);
                            return (
                                <InputField
                                    key={key}
                                    label={field?.origin === 'estimate' ? t('estimated', { name }) : name}
                                    value={field?.text ?? ''}
                                    onChangeText={text => onChange(typeMicronutrient(fields, key, text))}
                                    keyboardType="decimal-pad"
                                    suffix={MICRONUTRIENTS[key].unit}
                                    onCard
                                    style={styles.field}
                                    testID={`ingredient-${key}`}
                                />
                            );
                        })}
                    </View>
                </>
            ) : null}
        </FormSection>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    toggle: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
    },
    summary: {
        ...TEXT.listItem,
        flexShrink: 1,
        color: colors.text,
    },
    arrowUp: {
        transform: [{ rotate: '180deg' }],
    },
    hint: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    fields: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        // A label that wraps to two lines leaves its neighbour's field level with its own.
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        rowGap: 12,
    },
    field: {
        width: '48%',
        marginBottom: 0,
    },
});

export default MicronutrientFieldsCard;
