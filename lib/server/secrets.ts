import { ApiError } from "./core";
function bytes64(value: string) {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}
async function key() {
  try {
    const bytes = bytes64(process.env.SHARE_ENCRYPTION_KEY || "");
    if (bytes.length !== 32) throw new Error();
    return await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, [
      "encrypt",
      "decrypt",
    ]);
  } catch {
    throw new ApiError("Ключ защищённых ссылок ещё не настроен.", 503);
  }
}
export async function encryptToken(token: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await key(),
    new TextEncoder().encode(token),
  );
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(encrypted)));
}
export async function decryptToken(cipher: string) {
  const bytes = bytes64(cipher);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes.slice(0, 12) },
    await key(),
    bytes.slice(12),
  );
  return new TextDecoder().decode(plain);
}
