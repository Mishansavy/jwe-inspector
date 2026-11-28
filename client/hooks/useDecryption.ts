"use client";

import { useMemo, useRef, useState } from "react";
import { generateThrowawayPrivateKey } from "@/lib/crypto";
import { flipOneCiphertextCharacter, type TokenParts } from "@/lib/jwe";
import { bytesToHex, decryptAndVerify, readHeader, readPayload, unwrapContentKey } from "@/lib/jweManual";
import { FAILURE_MESSAGES, STEP_DEFS } from "@/lib/steps";
import type { PoemPayload, Scenario, StepFailure } from "@/lib/types";

const PAUSE_BETWEEN_STEPS_MS = 350;

type RunContext = { parts: TokenParts; useWrongKey: boolean };

export function useDecryption(parts: TokenParts | null, privateKey: CryptoKey | null) {
  const [scenario, setScenario] = useState<Scenario>("normal");
  const [completed, setCompleted] = useState(0);
  const [outputs, setOutputs] = useState<string[]>([]);
  const [failure, setFailure] = useState<StepFailure | null>(null);
  const [payload, setPayload] = useState<PoemPayload | null>(null);
  const [running, setRunning] = useState(false);

  const wrongKeyRef = useRef<CryptoKey | null>(null);
  const contentKeyRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const plaintextRef = useRef<Uint8Array | null>(null);
  const runIdRef = useRef(0);

  const tampered = useMemo(
    () => (parts && scenario === "tampered" ? flipOneCiphertextCharacter(parts) : null),
    [parts, scenario]
  );
  const workingParts = tampered?.parts ?? parts;

  const contextFor = (next: Scenario): RunContext | null => {
    if (!parts) return null;
    return {
      parts: next === "tampered" ? flipOneCiphertextCharacter(parts).parts : parts,
      useWrongKey: next === "wrongKey",
    };
  };

  const reset = () => {
    runIdRef.current += 1;
    setRunning(false);
    setCompleted(0);
    setOutputs([]);
    setFailure(null);
    setPayload(null);
    contentKeyRef.current = null;
    plaintextRef.current = null;
  };

  const executeStep = async (index: number, context: RunContext): Promise<string> => {
    if (!privateKey) throw new Error("Token is not loaded");
    switch (STEP_DEFS[index].id) {
      case "header":
        return readHeader(context.parts);
      case "unwrap": {
        const key = context.useWrongKey ? (wrongKeyRef.current ??= await generateThrowawayPrivateKey()) : privateKey;
        contentKeyRef.current = await unwrapContentKey(context.parts, key);
        return bytesToHex(contentKeyRef.current);
      }
      case "decrypt": {
        plaintextRef.current = await decryptAndVerify(context.parts, contentKeyRef.current as Uint8Array<ArrayBuffer>);
        return `${plaintextRef.current.length} bytes decrypted, tag verified`;
      }
      case "read": {
        const data = readPayload(plaintextRef.current as Uint8Array);
        setPayload(data);
        return `JSON with ${Object.keys(data).join(", ")}`;
      }
    }
  };

  const runSteps = async (start: number, end: number, context: RunContext | null) => {
    if (!context) return;
    const runId = runIdRef.current;
    setRunning(true);
    for (let index = start; index < end; index += 1) {
      try {
        const output = await executeStep(index, context);
        if (runIdRef.current !== runId) return;
        setOutputs((previous) => [...previous, output]);
        setCompleted(index + 1);
      } catch (e) {
        if (runIdRef.current !== runId) return;
        const name = e instanceof Error && e.name ? e.name : "Error";
        setFailure({ stepIndex: index, name, message: FAILURE_MESSAGES[STEP_DEFS[index].id] });
        break;
      }
      if (index + 1 < end) await new Promise((resolve) => setTimeout(resolve, PAUSE_BETWEEN_STEPS_MS));
      if (runIdRef.current !== runId) return;
    }
    setRunning(false);
  };

  const selectScenario = (next: Scenario) => {
    setScenario(next);
    reset();
    if (next !== "normal") void runSteps(0, STEP_DEFS.length, contextFor(next));
  };

  const runNext = () => {
    if (!running && !failure && completed < STEP_DEFS.length) void runSteps(completed, completed + 1, contextFor(scenario));
  };

  const runAll = () => {
    if (!running && !failure && completed < STEP_DEFS.length) void runSteps(completed, STEP_DEFS.length, contextFor(scenario));
  };

  return {
    scenario,
    selectScenario,
    original: parts,
    workingParts,
    markIndex: tampered?.index,
    completed,
    outputs,
    failure,
    payload,
    running,
    runNext,
    runAll,
    reset,
  };
}
