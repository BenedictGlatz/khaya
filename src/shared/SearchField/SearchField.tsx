import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { CloseIcon } from '@shared/icons';
import strings from './SearchField.i18n';

const CLEAR_HIT_SLOP = { top: 10, bottom: 10, left: 10, right: 10 };

/** Props of {@link SearchField}. */
export interface SearchFieldProps {
    /** What is typed so far. */
    value: string;
    onChangeText: (text: string) => void;
    /** Handle for end-to-end tests. */
    testID?: string;
}

/**
 * A one-line search box above a list, with a button that empties it.
 * Filtering is up to the list; see `matchesSearch` in `@core/utils/search`.
 * @param props - Component props, see {@link SearchFieldProps}
 * @returns The search field
 */
const SearchField = ({ value, onChangeText, testID }: SearchFieldProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);

    return (
        <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.surfaceLight }]}>
            <TextInput
                testID={testID}
                style={[styles.input, { color: colors.text }]}
                value={value}
                onChangeText={onChangeText}
                placeholder={t('placeholder')}
                placeholderTextColor={colors.textMuted}
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
                clearButtonMode="never"
            />
            {value ? (
                <TouchableOpacity onPress={() => onChangeText('')} hitSlop={CLEAR_HIT_SLOP} accessibilityRole="button" accessibilityLabel={t('clear')}>
                    <CloseIcon color={colors.textSecondary} size={18} />
                </TouchableOpacity>
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    box: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 12,
        borderWidth: 1,
        paddingHorizontal: 14,
        marginHorizontal: 20,
        marginBottom: 12,
    },
    input: {
        flex: 1,
        fontSize: 16,
        paddingVertical: 10,
    },
});

export default SearchField;
