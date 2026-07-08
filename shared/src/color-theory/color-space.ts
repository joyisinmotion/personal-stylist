export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface Lab {
  l: number;
  a: number;
  b: number;
}

export function hexToRgb(hex: string): Rgb {
  const normalized = hex.trim().replace(/^#/, '');
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((c) => c + c)
          .join('')
      : normalized;
  const intVal = parseInt(full, 16);
  if (full.length !== 6 || Number.isNaN(intVal)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  return {
    r: (intVal >> 16) & 255,
    g: (intVal >> 8) & 255,
    b: intVal & 255,
  };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const toHex = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function srgbChannelToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

// D65 reference white, sRGB primaries.
const REF_X = 95.047;
const REF_Y = 100.0;
const REF_Z = 108.883;

function labFPivot(t: number): number {
  const delta = 6 / 29;
  return t > Math.pow(delta, 3) ? Math.cbrt(t) : t / (3 * delta * delta) + 4 / 29;
}

/** Converts an sRGB hex color (e.g. "#a1b2c3") to CIE Lab space via XYZ (D65). */
export function hexToLab(hex: string): Lab {
  const { r, g, b } = hexToRgb(hex);
  const rl = srgbChannelToLinear(r) * 100;
  const gl = srgbChannelToLinear(g) * 100;
  const bl = srgbChannelToLinear(b) * 100;

  const x = rl * 0.4124 + gl * 0.3576 + bl * 0.1805;
  const y = rl * 0.2126 + gl * 0.7152 + bl * 0.0722;
  const z = rl * 0.0193 + gl * 0.1192 + bl * 0.9505;

  const fx = labFPivot(x / REF_X);
  const fy = labFPivot(y / REF_Y);
  const fz = labFPivot(z / REF_Z);

  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

/** Perceptual color distance (CIE76 Delta-E). Smaller = more similar. Typical "just noticeable difference" is ~2.3. */
export function deltaE76(a: Lab, b: Lab): number {
  return Math.sqrt((a.l - b.l) ** 2 + (a.a - b.a) ** 2 + (a.b - b.b) ** 2);
}

export function hexDeltaE(hexA: string, hexB: string): number {
  return deltaE76(hexToLab(hexA), hexToLab(hexB));
}
