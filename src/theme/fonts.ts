// The font files the app loads before its first screen (#243, ADR 0024).
// Each weight is imported on its own, so only these files are bundled and not
// the whole family with its italics.
import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka/600SemiBold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { Nunito_400Regular } from '@expo-google-fonts/nunito/400Regular';
import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { FONT_FAMILY } from './typography';

/** Family name → font file, for `useFonts`. The names are those of {@link FONT_FAMILY}. */
export const FONT_FILES = {
    [FONT_FAMILY.display600]: Fredoka_600SemiBold,
    [FONT_FAMILY.display700]: Fredoka_700Bold,
    [FONT_FAMILY.body400]: Nunito_400Regular,
    [FONT_FAMILY.body600]: Nunito_600SemiBold,
    [FONT_FAMILY.body700]: Nunito_700Bold,
    [FONT_FAMILY.body800]: Nunito_800ExtraBold,
};
