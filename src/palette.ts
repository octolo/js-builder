import {
  contrastingColor,
  generatedPaletteBackground,
  mixColor,
  readHexColor,
  toHex
} from "@octolo/js-ui";
import type { RGB } from "@octolo/js-ui";

export {
  contrastingColor,
  contrastRatio,
  mixColor,
  parseHexColor,
  readHexColor,
  toHex
} from "@octolo/js-ui";
export type { RGB } from "@octolo/js-ui";

export interface SurfacePalette {
  background?: string;
  borderColor?: string;
  color?: string;
  hoverBackground?: string;
  hoverColor?: string;
}

export function createSurfacePalette(
  style: SurfacePalette,
  primaryValue: string,
  secondaryValue: string,
  resolveBackground: (background: string, overlay?: string) => RGB,
  colorScheme: "light" | "dark" = "light"
): SurfacePalette {
  const values = { ...style };
  const primary = primaryValue ? readHexColor(primaryValue) : undefined;
  const secondary = secondaryValue ? readHexColor(secondaryValue) : undefined;
  const base = primary ?? secondary;
  if (!base) return values;

  const text = secondary ?? base;
  const surface = secondary ? mixColor(base, secondary, 0.7) : base;
  if (values.background === undefined) {
    values.background = generatedPaletteBackground(
      base, secondary, colorScheme === "dark"
    );
  }
  const background = resolveBackground(values.background);
  values.borderColor ??= contrastingColor(surface, background, 3);
  values.color ??= contrastingColor(text, background);
  values.hoverBackground ??= contrastingColor(surface, background, 1.5);
  values.hoverColor ??= contrastingColor(
    text,
    resolveBackground(values.background, values.hoverBackground)
  );
  return values;
}

export function hexFromRgb(color: RGB): string {
  return toHex(color);
}
