// What a font file import means to TypeScript: Metro turns it into an asset reference, which
// expo-font loads (see fonts.ts).
declare module '*.ttf' {
    const asset: number;
    export default asset;
}
