/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar } from 'react-native';
import { ASSISTANT_ROOM } from '@features/assistant/assistantRoom';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslations } from '@i18n/useTranslations';
import InputField from '@shared/InputField';
import Button from '@shared/Button';
import ScreenHeader from '@shared/ScreenHeader';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import SegmentedControl from '@shared/SegmentedControl';
import BackButton from '@shared/BackButton';
import BedtimeField from '@shared/BedtimeField';
import BottomBarSpace from '@shared/BottomBarSpace';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { RootScreenProps } from '@navigation/types';
import ActivityHoursFields from '@features/profile/ActivityHoursFields';
import TrainingExperienceField from '@features/profile/TrainingExperienceField';
import type { FormGender } from '../profileForm';
import { useProfileForm } from './useProfileForm';
import strings from './ProfileSetupScreen.i18n';
import { messageAlert } from '@core/utils/confirmAlert';
import { TOP_FADE_HEIGHT } from '@core/constants';
import BirthdayField from '@features/profile/BirthdayField';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING, SECTION_GAP } from '@theme/surfaces';
import TopFade from '@shared/TopFade';
import { useAutoSave } from '@shared/useAutoSave';
import AutoSaveNote from '@shared/AutoSaveNote';

/**
 * The profile form (#243), in cards: personal data and the hours of a typical
 * day; when editing also the calorie offset and gym cost. On the first setup it asks for the starting weight instead and has no bottom
 * navigation, since there is nowhere to go yet. Save stays below the form.
 * @param props - Screen props from the navigator
 * @returns Rendered profile setup screen
 */
const ProfileSetupScreen = ({ navigation }: RootScreenProps<'ProfileSetup'>): ReactElement => {
    const { t } = useTranslations(strings);
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const form = useProfileForm();
    const { values, setField } = form;

    const handleSave = async (): Promise<void> => {
        const outcome = await form.save();
        if (outcome === 'saved') {
            navigation.replace('CardSetup', { isFirstSetup: true });
        } else {
            messageAlert(t('common:error'), t(outcome === 'saveFailed' ? 'errorSave' : outcome), 'warning');
        }
    };

    // An edit saves itself; only a first setup, which needs everything filled in, has a button.
    useAutoSave(form.isFirstSetup ? null : 'profile', form.problem ? null : values, async () => {
        if (await form.save() === 'saveFailed') messageAlert(t('common:error'), t('errorSave'), 'warning');
    });

    return (
        <SafeAreaView edges={form.isFirstSetup ? undefined : TAB_SCREEN_EDGES} testID="screen-profile-setup" style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <ScreenHeader
                    title={t('title')}
                    subtitle={t('subtitle')}
                    leading={navigation.canGoBack() ? (
                        <BackButton onPress={() => navigation.goBack()} testID="profile-back" />
                    ) : null}
                />

                <View style={styles.section}>
                    <SectionHeader title={t('personalData')} />
                    <Card>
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
                            <SegmentedControl<FormGender>
                                options={[
                                    { value: 'M', label: t('male'), testID: 'profile-gender-m' },
                                    { value: 'F', label: t('female'), testID: 'profile-gender-f' },
                                ]}
                                selected={values.gender}
                                onSelect={gender => setField('gender', gender)}
                                stretch
                            />
                        </View>

                        {/* Height and, on the first setup, the starting weight side by side. */}
                        <View style={styles.pair}>
                            <InputField
                                label={t('height')}
                                value={values.height}
                                onChangeText={text => setField('height', text)}
                                placeholder="180"
                                testID="profile-height"
                                keyboardType="numeric"
                                suffix="cm"
                                style={styles.pairField}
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
                                    style={styles.pairField}
                                />
                            ) : null}
                        </View>
                    </Card>
                </View>

                {/* The finer points only come up when editing: a new profile starts without them. */}
                {form.isFirstSetup ? null : (
                    <View style={styles.section}>
                        <SectionHeader title={t('goalAndCost')} />
                        <Card style={styles.pair}>
                            <InputField
                                label={t('kcalAdjustment')}
                                value={values.kcalAdjustment}
                                onChangeText={text => setField('kcalAdjustment', text)}
                                placeholder="0"
                                keyboardType="numeric"
                                suffix={t('common:kcal')}
                                style={styles.pairField}
                                testID="profile-kcal-adjustment"
                            />
                            <InputField
                                label={t('gymCost')}
                                value={values.gymCost}
                                onChangeText={text => setField('gymCost', text)}
                                placeholder="50"
                                keyboardType="numeric"
                                suffix="€"
                                style={styles.pairField}
                                testID="profile-gym-cost"
                            />
                        </Card>
                    </View>
                )}

                {form.isFirstSetup ? null : (
                    <View style={styles.section}>
                        <TrainingExperienceField since={values.trainingSince} onChange={since => setField('trainingSince', since)} />
                    </View>
                )}

                {/* The first setup asks for it on the next page, with the cards. */}
                {form.isFirstSetup ? null : (
                    <View style={styles.section}>
                        <SectionHeader title={t('sleep')} />
                        <Card><BedtimeField /></Card>
                    </View>
                )}

                <View style={styles.section}>
                    <ActivityHoursFields
                        values={values.activities}
                        onChange={form.setActivity}
                        week={values.activityWeek}
                        followsRhythm={form.followsRhythm}
                        onWeekChange={form.isFirstSetup ? undefined : week => setField('activityWeek', week)}
                    />
                </View>
            </ScrollView>

            <View style={styles.saveBar}>
                {form.isFirstSetup
                    ? <Button title={t('saveAndContinue')} onPress={handleSave} loading={form.saving} testID="profile-save" />
                    : <AutoSaveNote problem={form.problem && t(form.problem)} />}
            </View>

            {form.isFirstSetup ? null : <BottomBarSpace fade={false} />}
            {/* Content scrolled up fades out under the status bar; drawn by the screen, so it moves with a swipe. */}
            <TopFade />
        </SafeAreaView>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // The native stack draws no header here: ScreenHeader has the back arrow. The
    // screen starts below the fade under the status bar (TopFade), as Settings does.
    container: {
        flex: 1,
        paddingTop: TOP_FADE_HEIGHT,
        backgroundColor: colors.background,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: PAGE_PADDING,
        paddingBottom: 40 + ASSISTANT_ROOM,
    },
    section: {
        marginTop: 16,
        marginBottom: SECTION_GAP - 10,
    },
    fieldContainer: {
        marginBottom: 16,
    },
    label: {
        ...TEXT.label,
        color: colors.textSecondary,
        marginBottom: 6,
        marginLeft: 4,
    },
    pair: {
        flexDirection: 'row',
        gap: 12,
    },
    pairField: {
        flex: 1,
    },
    // Below the form, so saving is always in reach.
    saveBar: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 8,
        paddingBottom: 12,
    },
});

export default ProfileSetupScreen;
