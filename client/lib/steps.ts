import type { PartName, TokenParts } from "@/lib/jwe";
import type { Scenario } from "@/lib/types";

export type StepId = "header" | "unwrap" | "decrypt" | "read";

export type StepDefinition = {
  id: StepId;
  title: string;
  description: string;
  involves: PartName[];
};

export const STEP_DEFS: StepDefinition[] = [
  {
    id: "header",
    title: "Read the header",
    description: "Decode part 1. It names the algorithms to use.",
    involves: ["header"],
  },
  {
    id: "unwrap",
    title: "Unwrap the AES key",
    description: "Open part 2 with your private key using RSA-OAEP-256.",
    involves: ["encryptedKey"],
  },
  {
    id: "decrypt",
    title: "Decrypt and check the tag",
    description: "AES-256-GCM decrypts part 4 and verifies part 5. The header is authenticated too.",
    involves: ["ciphertext", "header", "iv", "tag"],
  },
  {
    id: "read",
    title: "Read the payload",
    description: "The plaintext is JSON.",
    involves: [],
  },
];

export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: "normal", label: "Untouched token" },
  { id: "tampered", label: "Flip one character" },
  { id: "wrongKey", label: "Different key" },
];

export function describeScenario(
  scenario: Scenario,
  original: TokenParts | null,
  working: TokenParts | null,
  markIndex?: number
): string | null {
  if (scenario === "wrongKey") {
    return "Decrypting with a freshly generated private key, not the one the server encrypted for.";
  }
  if (scenario === "tampered" && original && working && markIndex !== undefined) {
    return `Ciphertext character ${markIndex + 1} changed from ${original.ciphertext[markIndex]} to ${working.ciphertext[markIndex]}. Everything else is untouched.`;
  }
  return null;
}

export const FAILURE_MESSAGES: Record<StepId, string> = {
  header: "The header could not be read or names an unsupported algorithm.",
  unwrap: "RSA-OAEP could not open the encrypted key with this private key.",
  decrypt: "The tag check failed: the header, ciphertext or tag changed.",
  read: "The plaintext is not the JSON this page expects.",
};
