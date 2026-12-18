/**
 * troika-three-text ships no type definitions. Only the call CodeArena makes is declared
 * (see DistrictLabels); drei's <Text> brings its own types.
 */
declare module "troika-three-text" {
  export function configureTextBuilder(config: {
    defaultFontURL?: string | null;
    unicodeFontsURL?: string | null;
    sdfGlyphSize?: number;
    sdfExponent?: number;
    sdfMargin?: number;
    textureWidth?: number;
    useWorker?: boolean;
  }): void;
}
