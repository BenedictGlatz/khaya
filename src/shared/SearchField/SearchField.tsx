import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { CloseIcon } from '@shared/icons';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET, PAGE_PADDING, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { SearchIcon } from './SearchIcon';
import strings from './SearchField.i18n';

const LARGE_HEIGHT = 52;
const CLEAR_HIT_SLOP = { top: 10, bottom: 10, left: 10, right: 10 };

/** Props of {@link SearchField}. */
export interface SearchFieldProps {
    /** What is typed so far. */
    value: string;
    onChangeText: (text: string) => void;
    /** Handle for end-to-end tests. */
    testID?: string;
    /** Takes the keyboard at once, for a field opened by a search button. */
    autoFocus?: boolean;
    /** What is searched, in place of the usual words. */
    placeholder?: string;
    /** Larger and without room around it, for a page that spaces its own parts. */
    isLarge?: boolean;
}

/**
 * A one-line search box above a list, with a button that empties it.
 * Filtering is up to the list; see `matchesSearch` in `@core/utils/search`.
 * @param props - Component props, see {@link SearchFieldProps}
 * @returns The search field
 */
const SearchField = ({ value, onChangeText, testID, autoFocus = false, placeholder, isLarge = false }: SearchFieldProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    // The focused field shows it on its rounded rim, in place of the browser's square outline.
    const [focused, setFocused] = useState(false);

    return (
        <View style={[styles.box, isLarge ? styles.large : null, { backgroundColor: colors.surface, borderColor: focused ? colors.primary : colors.edge }]}>
            <SearchIcon color={colors.textMuted} />
            <TextInput
                testID={testID}
                style={[styles.input, { color: colors.text }]}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder ?? t('placeholder')}
                placeholderTextColor={colors.textMuted}
                autoCorrect={false}
                autoFocus={autoFocus}
                autoCapitalize="none"
                returnKeyType="search"
                clearButtonMode="never"
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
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
        minHeight: MIN_TOUCH_TARGET + 4,
        borderRadius: (MIN_TOUCH_TARGET + 4) / 2,
        borderWidth: SMALL_EDGE_WIDTH,
        paddingHorizontal: 16,
        gap: 10,
        marginHorizontal: PAGE_PADDING,
        marginBottom: 14,
    },
    large: { minHeight: LARGE_HEIGHT, borderRadius: LARGE_HEIGHT / 2, marginHorizontal: 0, marginBottom: 0 },
    input: {
        ...TEXT.link,
        flex: 1,
        paddingVertical: 10,
        // Web: no square focus outline inside the rounded box (a solid one of width 0; the
        // browser's own style, auto, ignores the width); the rim shows the focus.
        outlineStyle: 'solid',
        outlineWidth: 0,
    },
});

export default SearchField;
