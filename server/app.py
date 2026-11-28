from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from jwcrypto import jwk, jwe
import base64
import json
import os
import time

app = FastAPI(title="JWE inspector API")

ALLOWED_ORIGINS = [origin.strip() for origin in os.environ.get("CORS_ORIGINS", "http://localhost:3000").split(",")]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

MAX_CLIENT_KEYS = 10_000
MAX_JWK_JSON_BYTES = 4096
MIN_RSA_BITS = 2048

# In-memory map: kid (RFC 7638 thumbprint) -> parsed public JWK
CLIENT_KEYS: dict[str, jwk.JWK] = {}

class RegisterKeyIn(BaseModel):
    kid: str
    public_jwk: dict

@app.middleware("http")
async def no_store(request: Request, call_next):
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    return response

def parse_public_rsa_jwk(raw: dict, kid: str) -> jwk.JWK:
    serialized = json.dumps(raw)
    if len(serialized) > MAX_JWK_JSON_BYTES:
        raise HTTPException(413, "JWK is too large")
    try:
        key = jwk.JWK.from_json(serialized)
    except Exception as e:
        raise HTTPException(400, f"Invalid JWK: {e}")
    if key.get("kty") != "RSA":
        raise HTTPException(400, "Only RSA keys are accepted")
    if key.has_private:
        raise HTTPException(400, "JWK must not contain private parameters")
    modulus = base64.urlsafe_b64decode(key["n"] + "=" * (-len(key["n"]) % 4))
    if len(modulus) * 8 < MIN_RSA_BITS:
        raise HTTPException(400, f"RSA modulus must be at least {MIN_RSA_BITS} bits")
    # Binding kid to the key stops a third party from overwriting someone else's kid
    if key.thumbprint() != kid:
        raise HTTPException(400, "kid must be the JWK SHA-256 thumbprint")
    return key

@app.get("/health")
def health():
    return {"ok": True}

@app.post("/register-key")
def register_key(body: RegisterKeyIn):
    key = parse_public_rsa_jwk(body.public_jwk, body.kid)
    if body.kid not in CLIENT_KEYS and len(CLIENT_KEYS) >= MAX_CLIENT_KEYS:
        raise HTTPException(503, "Key store is full")
    CLIENT_KEYS[body.kid] = key
    return {"ok": True}

@app.get("/secret")
def get_secret(kid: str):
    pub = CLIENT_KEYS.get(kid)
    if pub is None:
        raise HTTPException(404, "Unknown kid")

    # ✨ Your poem payload (plaintext before JWE)
    payload = {
        "title": "A Quiet Conspiracy of Stars",
        "author": "Anonymous",
        "issued_at": int(time.time()),
        "poem": (
            "I love you in the unshowy ways:\n"
            "the kettle reaching bloom-point,\n"
            "the window deciding to hold the morning.\n"
            "\n"
            "Your name is a soft password\n"
            "the day keeps forgetting\n"
            "until your laugh logs me in.\n"
            "\n"
            "We are two travelers with one map,\n"
            "folding the creases to bring\n"
            "distant towns together.\n"
            "\n"
            "Come closer—see how the night\n"
            "leans its shoulder into ours,\n"
            "a quiet conspiracy of stars,\n"
            "\n"
            "signing the dark with light enough\n"
            "to read your heartbeat by."
        ),
    }
    plaintext = json.dumps(payload).encode("utf-8")

    # Compact JWE using RSA-OAEP + A256GCM
    protected_hdr = json.dumps({
        "alg": "RSA-OAEP-256",
        "enc": "A256GCM",
        "kid": kid
    })

    token = jwe.JWE(
        plaintext=plaintext,
        protected=protected_hdr
    )
    token.add_recipient(pub)
    compact = token.serialize(compact=True)

    # Only this opaque blob goes over the wire
    return {"jwe": compact}
