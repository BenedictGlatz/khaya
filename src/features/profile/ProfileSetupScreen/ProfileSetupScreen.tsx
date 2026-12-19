/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslations } from '@i18n/useTranslations';
import InputField from '@shared/InputField';
import Button from '@shared/Button';
import BottomNav, { TAB_ROUTES } from '@shared/BottomNav';
import type { TabId } from '@shared/BottomNav';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { RootScreenProps } from '@navigation/types';
import ActivityHoursFields from '@features/profile/ActivityHoursFields';
import ShoppingDayPicker from '@features/profile/ShoppingDayPicker';
import type { FormGender } from '../profileForm';
import { useProfileForm } from './useProfileForm';
import strings from './ProfileSetupScreen.i18n';
import { messageAlert } from '@core/utils/confirmAlert';
import { TOP_FADE_HEIGHT } from '@core/constants';
import BirthdayField from '@features/profile/BirthdayField';
import { FONT_FAMILY } from '@theme/typography';

const GENDERS: FormGender[] = ['M', 'F'];

/**
 * The profile form: personal data, the calorie offset, gym cost, shopping day
 * and the hours of a typical day. On the first setup it also asks for the
 * starting weight and has no bottom navigation, since there is nowhere to go yet.
 * @param props - Screen props from the navigator
 * @returns Rendered profile setup screen
 */
const ProfileSetupScreen = ({ navigation }: RootScreenProps<'ProfileSetup'>): ReactElement => {
    const { t } = useTranslations(strings);
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const form = useProfileForm();
    const { values, setField } = form;

    const handleTabPress = (tabId: TabId): void => {
        navigation.navigate('Tabs', { screen: TAB_ROUTES[tabId] });
    };

    const handleSave = async (): Promise<void> => {
        const outcome = await form.save();
        if (outcome === 'saved') {
            navigation.replace('Tabs', { screen: 'Dashboard' });
        } else {
            messageAlert(t('common:error'), t(outcome === 'saveFailed' ? 'errorSave' : outcome));
        }
    };

    return (
        <SafeAreaView testID="screen-profile-setup" style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <Text style={styles.title}>{t('title')}</Text>
                    <Text style={styles.subtitle}>{t('subtitle')}</Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>{t('personalData')}</Text>

                    <InputField
                        label={t('name')}
                        value={values.name}
                        onChangeText={text => setField('name', text)}
                        placeholder={t('namePlaceholder')}
                        testID="profile-name"
                    />
                    <BirthdayField
                        label={t('birthday')}
                        value={values.birthday}
                        onChange={isoDate => setField('birthday', isoDate)}
                    />

                    <View style={styles.fieldContainer}>
                        <Text style={styles.label}>{t('gender')}</Text>
                        <View style={styles.genderContainer}>
                            {GENDERS.map(gender => {
                                const isSelected = values.gender === gender;
                                return (
                                    <TouchableOpacity
                                        key={gender}
                                        style={[styles.genderButton, isSelected && styles.genderButtonActive]}
                                        onPress={() => setField('gender', gender)}
                                        accessibilityRole="radio"
                                        accessibilityState={{ selected: isSelected }}
                                    >
                                        <Text style={[styles.genderButtonText, isSelected && styles.genderButtonTextActive]}>
                                            {gender === 'M' ? t('male') : t('female')}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>

                    <InputField
                        label={t('height')}
                        value={values.height}
                        onChangeText={text => setField('height', text)}
                        placeholder="180"
                        testID="profile-height"
                        keyboardType="numeric"
                        suffix="cm"
                    />

                    {form.isFirstSetup ? (
                        <InputField
                            label={t('startingWeight')}
                            value={values.initialWeight}
                            onChangeText={text => setField('initialWeight', text)}
                            placeholder="80.0"
                            testID="profile-weight"
                            keyboardType="numeric"
                            suffix={t('common:kg')}
                        />
                    ) : null}

                    <InputField
                        label={t('kcalAdjustment')}
                        value={values.kcalAdjustment}
                        onChangeText={text => setField('kcalAdjustment', text)}
                        placeholder="0"
                        keyboardType="numeric"
                        suffix={t('common:kcal')}
                    />
                    <InputField
                        label={t('gymCost')}
                        value={values.gymCost}
                        onChangeText={text => setField('gymCost', text)}
                        placeholder="50"
                        keyboardType="numeric"
                        suffix="€"
                    />

                    <ShoppingDayPicker selected={values.weekStartDay} onSelect={day => setField('weekStartDay', day)} />
                </View>

                <ActivityHoursFields values={values.activities} onChange={form.setActivity} />

                <View style={styles.buttonContainer}>
                    <Button title={t('saveAndContinue')} onPress={handleSave} loading={form.saving} testID="profile-save" />
                </View>
            </ScrollView>

            {form.isFirstSetup ? null : <BottomNav activeTab="home" onTabPress={handleTabPress} />}
        </SafeAreaView>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: {
        flex: 1,
        paddingTop: TOP_FADE_HEIGHT,
        backgroundColor: colors.background,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingBottom: 40,
    },
    header: {
        marginTop: 20,
        marginBottom: 32,
    },
    title: {
        fontSize: 32,
        fontFamily: FONT_FAMILY.body800,
        color: colors.text,
        marginBottom: 8,
    },
    subtitle: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 16,
        color: colors.textSecondary,
    },
    section: {
        marginBottom: 32,
    },
    sectionTitle: {
        fontSize: 20,
        fontFamily: FONT_FAMILY.body700,
        color: colors.primaryText,
        marginBottom: 8,
    },
    fieldContainer: {
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        fontFamily: FONT_FAMILY.body600,
        color: colors.textSecondary,
        marginBottom: 8,
    },
    genderContainer: {
        flexDirection: 'row',
        gap: 12,
    },
    genderButton: {
        flex: 1,
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 12,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.surfaceLight,
        alignItems: 'center',
    },
    genderButtonActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    genderButtonText: {
        fontSize: 14,
        fontFamily: FONT_FAMILY.body600,
        color: colors.textSecondary,
    },
    genderButtonTextActive: {
        color: colors.background,
    },
    buttonContainer: {
        marginTop: 16,
    },
});

export default ProfileSetupScreen;
