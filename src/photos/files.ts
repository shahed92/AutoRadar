// Checks on picture files before they are opened. The file's first bytes say what it really is,
// so a renamed document does not get through.
export const MOST_PHOTOS = 12;
export const LARGEST_FILE = 25 * 1024 * 1024;

export type Format = 'jpeg' | 'png' | 'webp' | 'heic';

export function formatOf(start: Uint8Array): Format | null {
  const text = (from: number, to: number) => String.fromCharCode(...start.slice(from, to));
  if (start[0] === 0xff && start[1] === 0xd8 && start[2] === 0xff) return 'jpeg';
  if (start[0] === 0x89 && text(1, 4) === 'PNG') return 'png';
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') return 'webp';
  if (text(4, 8) === 'ftyp' && /^(hei[cxms]|hev[cxms]|mif1|msf1)$/.test(text(8, 12))) return 'heic';
  return null;
}

/** How many of the 256 light and dark steps in two pictures differ. 0 means they look the same. */
export function difference(a: string, b: string) {
  let count = 0;
  for (let i = 0; i < a.length; i++) {
    for (let bits = parseInt(a[i], 16) ^ parseInt(b[i], 16); bits; bits &= bits - 1) count++;
  }
  return count;
}

export const LOOKS_THE_SAME = 12;
