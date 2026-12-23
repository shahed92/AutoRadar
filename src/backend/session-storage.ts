// On a phone, the login is kept in the system's secure storage (Keychain on iPhone,
// Keystore on Android). Some phones refuse large values there, so it is saved in pieces.
import * as SecureStore from 'expo-secure-store';

const PIECE_LENGTH = 1800;

async function pieceCount(key: string) {
  return Number((await SecureStore.getItemAsync(`${key}.count`)) ?? 0);
}

async function removeItem(key: string) {
  const count = await pieceCount(key);
  await SecureStore.deleteItemAsync(`${key}.count`);
  for (let i = 0; i < count; i++) await SecureStore.deleteItemAsync(`${key}.${i}`);
}

export const sessionStorage = {
  async getItem(key: string) {
    const count = await pieceCount(key);
    if (count === 0) return null;
    const pieces: string[] = [];
    for (let i = 0; i < count; i++) {
      const piece = await SecureStore.getItemAsync(`${key}.${i}`);
      if (piece === null) return null;
      pieces.push(piece);
    }
    return decodeURIComponent(pieces.join(''));
  },
  async setItem(key: string, value: string) {
    await removeItem(key);
    // Encoding first keeps every character one byte long, so pieces stay under the limit.
    const encoded = encodeURIComponent(value);
    const count = Math.ceil(encoded.length / PIECE_LENGTH);
    for (let i = 0; i < count; i++) {
      await SecureStore.setItemAsync(
        `${key}.${i}`,
        encoded.slice(i * PIECE_LENGTH, (i + 1) * PIECE_LENGTH),
      );
    }
    // Written last, so a half-finished save is never read back.
    await SecureStore.setItemAsync(`${key}.count`, String(count));
  },
  removeItem,
};
