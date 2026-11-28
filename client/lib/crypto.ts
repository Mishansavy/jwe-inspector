import { get, set } from 'idb-keyval';
import { compactDecrypt, exportJWK, calculateJwkThumbprint, JWK } from 'jose';

// v3 stores a non-extractable CryptoKey instead of a private JWK
const PRIVATE_KEY_IDB = 'jwe-demo:v3:privateKey';
const PUBLIC_KEY_IDB  = 'jwe-demo:v3:publicKeyJWK';
const KID_IDB         = 'jwe-demo:v3:kid';

const KEY_WRAP_ALG = 'RSA-OAEP-256';
const CONTENT_ENC_ALG = 'A256GCM';

export async function ensureKeypair() {
  const [privateKey, pubJwk, kid] = await Promise.all([
    get(PRIVATE_KEY_IDB),
    get(PUBLIC_KEY_IDB),
    get(KID_IDB),
  ]);

  if (privateKey && pubJwk && kid) {
    return { privateKey: privateKey as CryptoKey, pubJwk: pubJwk as JWK, kid: kid as string };
  }

  const keyPair = await window.crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    false,
    ['encrypt', 'decrypt']
  );

  const publicJwk = await exportJWK(keyPair.publicKey);
  const newKid = await calculateJwkThumbprint(publicJwk, 'sha256');

  publicJwk.kid = newKid;
  publicJwk.alg = KEY_WRAP_ALG;
  publicJwk.use = 'enc';
  publicJwk.key_ops = ['wrapKey', 'encrypt'];

  await Promise.all([
    set(PRIVATE_KEY_IDB, keyPair.privateKey),
    set(PUBLIC_KEY_IDB, publicJwk),
    set(KID_IDB, newKid),
  ]);

  return { privateKey: keyPair.privateKey, pubJwk: publicJwk, kid: newKid };
}

export async function registerPublicKey(apiBase: string, pubJwk: JWK, kid: string) {
  const res = await fetch(`${apiBase}/register-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({ kid, public_jwk: pubJwk }),
  });
  if (!res.ok) throw new Error(`Register failed: ${res.status}`);
}

export async function decryptJWE(compactJwe: string, privateKey: CryptoKey) {
  const { plaintext } = await compactDecrypt(compactJwe, privateKey, {
    keyManagementAlgorithms: [KEY_WRAP_ALG],
    contentEncryptionAlgorithms: [CONTENT_ENC_ALG],
  });
  return JSON.parse(new TextDecoder().decode(plaintext));
}
