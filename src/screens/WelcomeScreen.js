import React from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Svg, { Path, Circle } from 'react-native-svg';
import Button from '../components/Button';
import colors from '../theme/colors';

// Leaf/Sprout Logo matching the mockup
const Logo = () => (
    <View style={styles.logoContainer}>
        <Svg width="60" height="60" viewBox="0 0 60 60" fill="none">
            {/* Leaf shape */}
            <Path
                d="M30 10C30 10 15 20 15 35C15 45 22 52 30 52C38 52 45 45 45 35C45 20 30 10 30 10Z"
                fill={colors.primary}
            />
            {/* Stem */}
            <Path
                d="M30 35C30 35 25 30 22 25"
                stroke={colors.background}
                strokeWidth="3"
                strokeLinecap="round"
            />
            <Circle cx="30" cy="35" r="3" fill={colors.background} />
        </Svg>
    </View>
);

/**
 * Welcome screen with app branding and get-started navigation.
 * @param {object} props - Component props
 * @param {object} props.navigation - React Navigation navigation object
 * @returns {React.ReactElement} Rendered welcome screen
 */
const WelcomeScreen = ({ navigation }) => {
    const { t } = useTranslation();
    const handleGetStarted = () => {
        navigation.navigate('ProfileSetup');
    };

    const handleLogin = () => {
        // TODO: Implement login functionality
        // For now, navigate to Dashboard with demo data
        navigation.navigate('Dashboard');
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={colors.background} />

            <View style={styles.content}>
                {/* Logo and Title */}
                <View style={styles.header}>
                    <Logo />
                    <Text style={styles.title}>{t('welcome.title1')}</Text>
                    <Text style={styles.title}>{t('welcome.title2')}</Text>
                </View>

                {/* Tagline */}
                <View style={styles.tagline}>
                    <Text style={styles.taglineTitle}>{t('welcome.tagline1')}</Text>
                    <Text style={styles.taglineTitle}>{t('welcome.tagline2')}</Text>
                    <Text style={styles.taglineSubtitle}>
                        {t('welcome.subtitle')}
                    </Text>
                </View>

                {/* Buttons */}
                <View style={styles.buttons}>
                    <Button
                        title={t('welcome.getStarted')}
                        onPress={handleGetStarted}
                        variant="primary"
                    />
                    <View style={styles.buttonSpacer} />
                    <Button
                        title={t('welcome.login')}
                        onPress={handleLogin}
                        variant="secondary"
                    />
                </View>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    content: {
        flex: 1,
        paddingHorizontal: 32,
        justifyContent: 'center',
    },
    header: {
        marginBottom: 60,
    },
    logoContainer: {
        marginBottom: 24,
    },
    title: {
        fontSize: 40,
        fontWeight: 'bold',
        color: colors.text,
        lineHeight: 48,
    },
    tagline: {
        marginBottom: 60,
    },
    taglineTitle: {
        fontSize: 24,
        fontWeight: '600',
        color: colors.primary,
        lineHeight: 32,
    },
    taglineSubtitle: {
        fontSize: 14,
        color: colors.textSecondary,
        marginTop: 12,
        lineHeight: 20,
    },
    buttons: {
        width: '100%',
    },
    buttonSpacer: {
        height: 12,
    },
});

export default WelcomeScreen;
