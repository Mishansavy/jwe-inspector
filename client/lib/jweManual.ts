import type { TokenParts } from "@/lib/jwe";
import type { PoemPayload } from "@/lib/types";

const SUPPORTED_ALG = "RSA-OAEP-256";
const SUPPORTED_ENC = "A256GCM";
const TAG_BITS = 128;

export function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function readHeader(parts: TokenParts): string {
  const text = new TextDecoder().decode(base64UrlToBytes(parts.header));
  const header = JSON.parse(text) as { alg?: string; enc?: string };
  if (header.alg !== SUPPORTED_ALG || header.enc !== SUPPORTED_ENC) {
    throw new Error(`Unsupported algorithms: ${header.alg} / ${header.enc}`);
  }
  return JSON.stringify(header, null, 2);
}

export async function unwrapContentKey(parts: TokenParts, privateKey: CryptoKey): Promise<Uint8Array<ArrayBuffer>> {
  const contentKey = await crypto.subtle.decrypt(
    { name: "RSA-OAEP" },
    privateKey,
    base64UrlToBytes(parts.encryptedKey)
  );
  return new Uint8Array(contentKey);
}

// The protected header is the AES-GCM additional data, so editing it fails the tag check
export async function decryptAndVerify(parts: TokenParts, contentKey: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const aesKey = await crypto.subtle.importKey("raw", contentKey, "AES-GCM", false, ["decrypt"]);
  const ciphertext = base64UrlToBytes(parts.ciphertext);
  const tag = base64UrlToBytes(parts.tag);
  const sealed = new Uint8Array(ciphertext.length + tag.length);
  sealed.set(ciphertext);
  sealed.set(tag, ciphertext.length);

  const plaintext = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: base64UrlToBytes(parts.iv),
      additionalData: new TextEncoder().encode(parts.header),
      tagLength: TAG_BITS,
    },
    aesKey,
    sealed
  );
  return new Uint8Array(plaintext);
}

export function readPayload(plaintext: Uint8Array): PoemPayload {
  const data = JSON.parse(new TextDecoder().decode(plaintext)) as Partial<PoemPayload> | null;
  if (typeof data?.title !== "string" || typeof data.poem !== "string") {
    throw new Error("Payload is missing a title or poem");
  }
  return data as PoemPayload;
}
