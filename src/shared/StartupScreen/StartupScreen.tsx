import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View, ActivityIndicator, Text } from 'react-native';
import { darkTheme } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import strings from './StartupScreen.i18n';
import { FONT_FAMILY } from '@theme/typography';

/** Props of {@link StartupScreen}. */
export interface StartupScreenProps {
    /** Why the database could not be opened, or null while it is still opening. */
    errorMessage: string | null;
}

/**
 * What the app shows until the database is open: a spinner, or why it failed.
 * It renders before the theme provider, whose saved choice is not read yet, so
 * it always uses the dark theme, the app's default.
 * @param props - Component props, see {@link StartupScreenProps}
 * @returns The rendered screen
 */
const StartupScreen = ({ errorMessage }: StartupScreenProps): ReactElement => {
    const { t } = useTranslations(strings);

    return (
        <View style={styles.container}>
            {errorMessage !== null ? (
                <Text style={styles.errorText}>{t('databaseError', { error: errorMessage })}</Text>
            ) : (
                <>
                    <ActivityIndicator size="large" color={darkTheme.primary} />
                    <Text style={styles.loadingText}>{t('initializing')}</Text>
                </>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: darkTheme.background,
    },
    loadingText: {
        marginTop: 16,
        fontFamily: FONT_FAMILY.body600,
        fontSize: 16,
        color: darkTheme.primary,
    },
    errorText: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 16,
        textAlign: 'center',
        padding: 20,
        color: darkTheme.error,
    },
});

export default StartupScreen;
