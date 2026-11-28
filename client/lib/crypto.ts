import { get, set } from 'idb-keyval';
import { exportJWK, calculateJwkThumbprint, JWK } from 'jose';

// v3 stores a non-extractable CryptoKey instead of a private JWK
const PRIVATE_KEY_IDB = 'jwe-demo:v3:privateKey';
const PUBLIC_KEY_IDB  = 'jwe-demo:v3:publicKeyJWK';
const KID_IDB         = 'jwe-demo:v3:kid';

const KEY_WRAP_ALG = 'RSA-OAEP-256';

const RSA_KEY_PARAMS: RsaHashedKeyGenParams = {
  name: 'RSA-OAEP',
  modulusLength: 2048,
  publicExponent: new Uint8Array([1, 0, 1]),
  hash: 'SHA-256',
};

async function loadOrCreateKeypair() {
  const [privateKey, pubJwk, kid] = await Promise.all([
    get(PRIVATE_KEY_IDB),
    get(PUBLIC_KEY_IDB),
    get(KID_IDB),
  ]);

  if (privateKey && pubJwk && kid) {
    return { privateKey: privateKey as CryptoKey, pubJwk: pubJwk as JWK, kid: kid as string };
  }

  const keyPair = await window.crypto.subtle.generateKey(RSA_KEY_PARAMS, false, ['encrypt', 'decrypt']);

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

let keypairPromise: ReturnType<typeof loadOrCreateKeypair> | null = null;

// Memoized so React StrictMode's double effect run cannot create two keypairs
export function ensureKeypair() {
  keypairPromise ??= loadOrCreateKeypair();
  return keypairPromise;
}

export async function generateThrowawayPrivateKey(): Promise<CryptoKey> {
  const keyPair = await window.crypto.subtle.generateKey(RSA_KEY_PARAMS, false, ['encrypt', 'decrypt']);
  return keyPair.privateKey;
}

export async function registerPublicKey(apiBase: string, pubJwk: JWK, kid: string) {
  const res = await fetch(`${apiBase}/register-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({ kid, public_jwk: pubJwk }),
  });
  if (!res.ok) throw new Error(`Register failed: ${res.status}`);
  return res.status;
}
