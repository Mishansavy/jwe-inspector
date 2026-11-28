"use client";

import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/config";
import { ensureKeypair, registerPublicKey } from "@/lib/crypto";
import { splitToken, type TokenParts } from "@/lib/jwe";

type SessionStatus = "loading" | "ready" | "error";

export function useJweSession() {
  const [status, setStatus] = useState<SessionStatus>("loading");
  const [parts, setParts] = useState<TokenParts | null>(null);
  const [privateKey, setPrivateKey] = useState<CryptoKey | null>(null);
  const [kid, setKid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const keypair = await ensureKeypair();
        await registerPublicKey(API_BASE, keypair.pubJwk, keypair.kid);

        const response = await fetch(`${API_BASE}/secret?kid=${encodeURIComponent(keypair.kid)}`, { cache: "no-store" });
        if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);
        const { jwe } = await response.json();

        if (cancelled) return;
        setParts(splitToken(jwe));
        setPrivateKey(keypair.privateKey);
        setKid(keypair.kid);
        setStatus("ready");
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
        setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return { status, parts, privateKey, kid, error };
}
