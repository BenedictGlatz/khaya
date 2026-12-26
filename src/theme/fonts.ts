// The font files the app loads before its first screen (#243, ADR 0024).
// They are copies of the Google Fonts files (SIL Open Font License, see assets/fonts/OFL-*.txt)
// kept in the repository rather than imported from @expo-google-fonts: the web export would put
// them under assets/node_modules/, and Cloudflare Pages does not upload folders of that name, so
// the web app fell back to the system font.
import Fredoka_500Medium from '../../assets/fonts/Fredoka_500Medium.ttf';
import Fredoka_600SemiBold from '../../assets/fonts/Fredoka_600SemiBold.ttf';
import Fredoka_700Bold from '../../assets/fonts/Fredoka_700Bold.ttf';
import Nunito_400Regular from '../../assets/fonts/Nunito_400Regular.ttf';
import Nunito_600SemiBold from '../../assets/fonts/Nunito_600SemiBold.ttf';
import Nunito_700Bold from '../../assets/fonts/Nunito_700Bold.ttf';
import Nunito_800ExtraBold from '../../assets/fonts/Nunito_800ExtraBold.ttf';
import { FONT_FAMILY } from './typography';

/** Family name → font file, for `useFonts`. The names are those of {@link FONT_FAMILY}. */
export const FONT_FILES = {
    [FONT_FAMILY.display500]: Fredoka_500Medium,
    [FONT_FAMILY.display600]: Fredoka_600SemiBold,
    [FONT_FAMILY.display700]: Fredoka_700Bold,
    [FONT_FAMILY.body400]: Nunito_400Regular,
    [FONT_FAMILY.body600]: Nunito_600SemiBold,
    [FONT_FAMILY.body700]: Nunito_700Bold,
    [FONT_FAMILY.body800]: Nunito_800ExtraBold,
};
