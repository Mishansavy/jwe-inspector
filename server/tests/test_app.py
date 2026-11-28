import json

import pytest
from fastapi.testclient import TestClient
from jwcrypto import jwe, jwk

import app as server

ALLOWED_ORIGIN = "http://localhost:3000"


@pytest.fixture(autouse=True)
def empty_key_store():
    server.CLIENT_KEYS.clear()
    yield
    server.CLIENT_KEYS.clear()


@pytest.fixture
def client():
    return TestClient(server.app)


def make_rsa_key(size: int = 2048) -> jwk.JWK:
    return jwk.JWK.generate(kty="RSA", size=size)


def public_json(key: jwk.JWK) -> dict:
    return json.loads(key.export_public())


def register(client: TestClient, key: jwk.JWK, kid: str | None = None, public: dict | None = None):
    return client.post(
        "/register-key",
        json={"kid": kid or key.thumbprint(), "public_jwk": public or public_json(key)},
    )


def test_registered_key_can_decrypt_secret(client):
    key = make_rsa_key()
    assert register(client, key).status_code == 200

    response = client.get("/secret", params={"kid": key.thumbprint()})
    token = jwe.JWE()
    token.deserialize(response.json()["jwe"], key=key)

    assert token.jose_header["alg"] == "RSA-OAEP-256"
    assert token.jose_header["enc"] == "A256GCM"
    assert token.jose_header["kid"] == key.thumbprint()
    assert json.loads(token.payload)["title"] == "A Quiet Conspiracy of Stars"


def test_registering_the_same_key_twice_is_allowed(client):
    key = make_rsa_key()
    assert register(client, key).status_code == 200
    assert register(client, key).status_code == 200


def test_unknown_kid_returns_404(client):
    assert client.get("/secret", params={"kid": "missing"}).status_code == 404


def test_kid_must_be_the_key_thumbprint(client):
    key = make_rsa_key()
    assert register(client, key, kid="someone-elses-kid").status_code == 400


def test_private_parameters_are_rejected(client):
    key = make_rsa_key()
    private = json.loads(key.export_private())
    assert register(client, key, public=private).status_code == 400


def test_small_rsa_keys_are_rejected(client):
    assert register(client, make_rsa_key(1024)).status_code == 400


def test_non_rsa_keys_are_rejected(client):
    ec_key = jwk.JWK.generate(kty="EC", crv="P-256")
    assert register(client, ec_key).status_code == 400


def test_oversized_jwk_is_rejected(client):
    key = make_rsa_key()
    padded = {**public_json(key), "padding": "x" * server.MAX_JWK_JSON_BYTES}
    assert register(client, key, public=padded).status_code == 413


def test_key_store_stops_growing_at_the_cap(client, monkeypatch):
    monkeypatch.setattr(server, "MAX_CLIENT_KEYS", 1)
    first, second = make_rsa_key(), make_rsa_key()
    assert register(client, first).status_code == 200
    assert register(client, second).status_code == 503
    assert register(client, first).status_code == 200


def test_responses_are_not_cacheable(client):
    assert client.get("/health").headers["cache-control"] == "no-store"


def test_cors_allows_the_configured_origin(client):
    response = client.options(
        "/register-key",
        headers={"Origin": ALLOWED_ORIGIN, "Access-Control-Request-Method": "POST"},
    )
    assert response.headers["access-control-allow-origin"] == ALLOWED_ORIGIN


def test_cors_blocks_other_origins(client):
    response = client.options(
        "/register-key",
        headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "POST"},
    )
    assert "access-control-allow-origin" not in response.headers
