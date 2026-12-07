/**
 * The pixel size of a costume, read from its bytes without decoding it.
 *
 * The grader has no renderer, but "is the cat touching the star" and "did the
 * sprite stop at the edge" both depend on how big a sprite is. This reads the
 * size the way the real renderer would see it: the SVG's own dimensions, or a
 * bitmap's header. Decoding pixels is never needed for a bounding box.
 *
 * Returns null when the size cannot be determined. The caller falls back to a
 * fixed size; it never guesses from the file name or the costume name.
 */

export interface Size {
  width: number;
  height: number;
}

const decoder = new TextDecoder();

function svgSize(text: string): Size | null {
  const tag = /<svg\b[^>]*>/i.exec(text)?.[0];
  if (!tag) return null;
  const attr = (name: string): number | null => {
    const m = new RegExp(`\\s${name}\\s*=\\s*["']\\s*([0-9.]+)(px)?\\s*["']`, "i").exec(tag);
    return m ? Number(m[1]) : null;
  };
  const width = attr("width");
  const height = attr("height");
  if (width && height) return { width, height };
  const viewBox = /\sviewBox\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
  if (viewBox) {
    const parts = viewBox.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) return { width: parts[2], height: parts[3] };
  }
  return null;
}

function pngSize(bytes: Uint8Array): Size | null {
  // Signature (8) + IHDR length (4) + "IHDR" (4), then width and height.
  if (bytes.length < 24 || bytes[0] !== 0x89 || bytes[1] !== 0x50) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

function jpegSize(bytes: Uint8Array): Size | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) return null;
    const marker = bytes[i + 1];
    const length = (bytes[i + 2] << 8) | bytes[i + 3];
    // SOF0..SOF15, excluding DHT (C4), JPG (C8) and DAC (CC).
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: (bytes[i + 5] << 8) | bytes[i + 6], width: (bytes[i + 7] << 8) | bytes[i + 8] };
    }
    i += 2 + length;
  }
  return null;
}

/**
 * @param bitmapResolution 2 for Scratch 3 bitmaps, which are stored at twice
 *   their stage size. SVGs are always 1.
 */
export function costumeSize(
  dataFormat: string,
  bytes: Uint8Array,
  bitmapResolution = 1,
): Size | null {
  if (dataFormat === "svg") return svgSize(decoder.decode(bytes));
  const raw = dataFormat === "png" ? pngSize(bytes) : dataFormat === "jpg" ? jpegSize(bytes) : null;
  if (!raw) return null;
  const r = bitmapResolution > 0 ? bitmapResolution : 1;
  return { width: raw.width / r, height: raw.height / r };
}

/**
 * Sizes of library costumes a project may reference without carrying their
 * bytes — a starter project written as JSON, say. Read from the SVGs that ship
 * with the editor (`scratch-gui/src/lib/default-project`), not estimated.
 */
export const LIBRARY_SIZES: Readonly<Record<string, Size>> = {
  // Scratch cat, costume1
  bcf454acf82e4504149f7ffe07081dbc: { width: 95.17898101806641, height: 100.04156036376953 },
  // Scratch cat, costume2
  "0fb9be3e8397c983338cb71dc84d0b25": { width: 91.90780944824219, height: 105.20907897949219 },
  // Blank backdrop
  cd21514d0531fdffb22204e0ec5ed84a: { width: 2, height: 2 },
};
