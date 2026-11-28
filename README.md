# JWE inspector

[![CI](https://github.com/Mishansavy/jwe-inspector/actions/workflows/ci.yml/badge.svg)](https://github.com/Mishansavy/jwe-inspector/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A small FastAPI and Next.js app for learning what a JSON Web Encryption (JWE) token is. The server encrypts a poem to a key your browser generates. The browser then opens the token one step at a time, in front of you, and you can break it to see where it fails.

The network only ever carries the encrypted token. The page shows that token in full, splits it into its five parts, and decrypts it by hand with the Web Crypto API.

![The inspector showing a token split into five colored parts, with the decrypt stepper on the right](docs/inspector.png)

## What a JWE is

A compact JWE is five base64url strings joined by dots:

```
header . encrypted key . iv . ciphertext . tag
```

- The header is JSON naming the algorithms and the key id. It is not secret.
- The encrypted key is a random AES key, encrypted with the recipient's RSA public key. Only the matching private key can recover it.
- The IV is a fresh random value for AES-GCM. It is not secret, but it must never repeat for the same key.
- The ciphertext is the payload, encrypted with that AES key.
- The tag is an authentication value over the header and the ciphertext. If either changes, decryption fails.

This app uses `RSA-OAEP-256` to wrap the key and `A256GCM` for the content.

JWE is not JWS or JWT. A JWS is signed so you can check who wrote it, and it has three parts. A JWE is encrypted so only the recipient can read it, and it has five. A JWT is a claims format that can travel inside either one.

## Run it

You need Python 3.12 (the version this was tested on) and Node 18.17 or later.

```bash
git clone https://github.com/Mishansavy/jwe-inspector.git
cd jwe-inspector
```

Server:

```bash
cd server
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload --port 8000
```

Client:

```bash
cd client
npm install
npm run dev
```

Open http://localhost:3000.

## Using the inspector

1. The token appears at the top with each part in its own color. The Parts list below it shows the size of each part. Select a part to see the decoded header JSON or a hex dump of its bytes.
2. In "Decrypt it by hand", press Next step four times, or Run all. Each step shows its real output: the decoded header, the 32-byte AES key, the plaintext size with the verified tag, and finally the payload. The parts used by the current step are highlighted in the token.
3. Choose "Flip one character". One character in the ciphertext changes, the page marks it, and decryption stops at step 3 because the tag no longer matches.
4. Choose "Different key". The browser tries a freshly generated private key and stops at step 2, because that key cannot open the encrypted key.

The page writes the algorithm out by hand so each step is visible. In real code, use a library such as `jose`, which does this for you. A library also reports the same generic error for a bad key and a bad tag, so an attacker cannot tell which step failed. The by-hand version reports each failure separately so you can see where it happened.

## How it works

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant S as FastAPI server
    participant K as Key store

    Note over B: Generate a non-extractable RSA keypair, kid is the JWK thumbprint
    B->>S: POST /register-key with kid and public_jwk
    S->>S: Check RSA, size, no private parts, kid equals thumbprint
    S->>K: Save kid and public key
    S-->>B: 200 OK

    B->>S: GET /secret with kid
    S->>K: Look up the public key
    S->>S: Encrypt the JSON as a JWE
    S-->>B: jwe, a five part compact token

    Note over B: Unwrap the AES key, decrypt with AES-GCM, check the tag
```

The private key is created with `extractable: false` and stored in IndexedDB as a `CryptoKey`. Scripts on the page can ask it to decrypt, but cannot read or copy the key material.

The `kid` is the RFC 7638 thumbprint of the public key. The server recomputes it, so nobody can register their own key under someone else's `kid`.

## Project layout

```
server/
  app.py              FastAPI app
  tests/              pytest suite
client/
  app/                page, layout, styles
  components/         one component per file
  hooks/              session, decryption, part selection
  lib/
    crypto.ts         key generation and registration
    jweManual.ts      the by-hand decrypt steps
    jwe.ts            splitting the token, part descriptions
    steps.ts          step and scenario definitions
```

## API

### `POST /register-key`

Registers a client public key.

```json
{
  "kid": "<base64url SHA-256 thumbprint of the key>",
  "public_jwk": {
    "kty": "RSA",
    "n": "...",
    "e": "AQAB",
    "alg": "RSA-OAEP-256",
    "use": "enc",
    "key_ops": ["wrapKey", "encrypt"],
    "kid": "<same thumbprint>"
  }
}
```

Returns `{ "ok": true }`. Errors:

- `400`: not an RSA key, modulus under 2048 bits, the JWK contains private parameters, or `kid` is not the key's thumbprint.
- `413`: the JWK is larger than 4096 bytes of JSON.
- `503`: the key store is full at 10,000 keys.

### `GET /secret?kid=...`

Returns `{ "jwe": "<compact token>" }`. The decrypted payload looks like this:

```json
{
  "title": "A Quiet Conspiracy of Stars",
  "author": "Anonymous",
  "issued_at": 1710000000,
  "poem": "I love you in the unshowy ways:\n..."
}
```

An unknown `kid` returns `404`. Every response carries `Cache-Control: no-store`.

## Configuration

| Variable | Where | Default |
| --- | --- | --- |
| `CORS_ORIGINS` | server | `http://localhost:3000`, comma separated |
| `NEXT_PUBLIC_API_URL` | client | `http://localhost:8000` |

Copy `.env.example` in each folder to get started.

## Tests

```bash
cd server
pip install -r requirements-dev.txt
pytest
```

The suite covers the round trip, `kid` binding, key validation, the size and key-count limits, `no-store`, and CORS. The client has a type check: `npm run typecheck`.

## What this does not protect

- `/secret` has no authentication. Anyone can register a key and receive a payload encrypted to it. The encryption covers data in transit and in logs. It does not control who can get the data.
- The browser has to decrypt to display the poem. A compromised page or extension can read the plaintext.
- Keys live in server memory. A restart clears them, and the client registers again on every load.
- There is no rate limiting on `/register-key`. Put one in front of the app before exposing it.
- Next.js 14.2 has open security advisories that are fixed only in newer major versions. That is acceptable for a local demo. Upgrade before deploying.

## Troubleshooting

If the page is blank or says "Server unreachable", check that the server is running on port 8000 and that `CORS_ORIGINS` includes the page's origin.

If keys look stale, clear the site's IndexedDB or run `indexedDB.deleteDatabase("keyval-store")` in the console.

An HTTPS client cannot call an HTTP server, so serve both over the same scheme.

## Variations

To rotate keys, generate a new keypair, which gives a new `kid`, register it, and keep the old private key until in-flight tokens expire.

To use ECDH-ES instead of RSA, generate X25519 keys and use `ECDH-ES+A256KW` with `A256GCM`, which `jose` supports. The flow stays the same. This is JWE ECDH-ES, not HPKE.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and guidelines, and [SECURITY.md](SECURITY.md) for how to report a problem.

## License

MIT. See [LICENSE](LICENSE).
