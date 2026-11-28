export const PART_NAMES = ["header", "encryptedKey", "iv", "ciphertext", "tag"] as const;

export type PartName = (typeof PART_NAMES)[number];
export type TokenParts = Record<PartName, string>;

export const PART_NOTES: Record<PartName, { title: string; note: string }> = {
  header: {
    title: "Header",
    note: "Algorithm names and the key id, as plain base64url JSON. Anyone can read it, and it is covered by the tag, so editing it breaks decryption.",
  },
  encryptedKey: {
    title: "Encrypted key",
    note: "A random AES key the server generated, encrypted with your public key. Only your private key can recover it.",
  },
  iv: {
    title: "IV",
    note: "A fresh random value for AES-GCM. Not secret, but never reused with the same key.",
  },
  ciphertext: {
    title: "Ciphertext",
    note: "The payload encrypted with that AES key. This is all the network sees of the poem.",
  },
  tag: {
    title: "Tag",
    note: "A check value over the header and ciphertext. Decryption fails if either one changed.",
  },
};

export function splitToken(token: string): TokenParts {
  const segments = token.split(".");
  if (segments.length !== PART_NAMES.length) {
    throw new Error(`Expected ${PART_NAMES.length} JWE parts, got ${segments.length}`);
  }
  const [header, encryptedKey, iv, ciphertext, tag] = segments;
  return { header, encryptedKey, iv, ciphertext, tag };
}

export function joinToken(parts: TokenParts): string {
  return PART_NAMES.map((name) => parts[name]).join(".");
}

export function base64UrlByteLength(value: string): number {
  return Math.floor((value.length * 3) / 4);
}

export function flipOneCiphertextCharacter(parts: TokenParts): { parts: TokenParts; index: number } {
  const index = Math.floor(parts.ciphertext.length / 2);
  const original = parts.ciphertext[index];
  const replacement = original === "A" ? "B" : "A";
  const ciphertext = parts.ciphertext.slice(0, index) + replacement + parts.ciphertext.slice(index + 1);
  return { parts: { ...parts, ciphertext }, index };
}
