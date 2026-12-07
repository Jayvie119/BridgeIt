import { stepPda } from "./pda";
import type {
  BridgeEvent,
  ChainConfig,
  GlobalConfig,
  GlobalMoveOutcome,
  InvariantStatus,
} from "./types";

const EPSILON = 1e-9;

const INITIAL_CHAIN: ChainConfig = { state: "q0", stack: ["Z0"], ledgerValue: 0 };

/** C0 = (⟨q0, Z0, 0⟩, ⟨q0, Z0, 0⟩, ε, ε) */
export const INITIAL_CONFIG: GlobalConfig = {
  a1: INITIAL_CHAIN,
  a2: INITIAL_CHAIN,
  c12: [],
  c21: [],
};

export function checkInvariant(config: GlobalConfig): InvariantStatus {
  const locked = config.a1.ledgerValue;
  const minted = config.a2.ledgerValue;
  const inTransit = config.c12.reduce((sum, value) => sum + value, 0);
  return {
    locked,
    minted,
    inTransit,
    holds: Math.abs(locked - (minted + inTransit)) <= EPSILON,
  };
}

/** FIFO receive: only the head (index 0) can be consumed. */
function dequeueIfHead(queue: readonly number[], value: number): readonly number[] {
  return queue.length > 0 && queue[0] === value ? queue.slice(1) : queue;
}

/**
 * Global move ⊢. Ledger and channel effects of send/recv apply even when the
 * local PDA traps; such a step is unsafe regardless.
 */
export function applyGlobalMove(config: GlobalConfig, event: BridgeEvent): GlobalMoveOutcome {
  const onA1 = event.chain === "A1";
  const local = onA1 ? config.a1 : config.a2;
  const move = stepPda(local.state, local.stack, event.kind);

  let { ledgerValue } = local;
  let { c12, c21 } = config;

  if (event.kind === "send") {
    if (onA1) {
      ledgerValue += event.value;
      c12 = [...c12, event.value];
    } else {
      c21 = [...c21, event.value];
    }
  } else if (event.kind === "recv") {
    if (onA1) {
      c21 = dequeueIfHead(c21, event.value);
    } else {
      ledgerValue += event.value;
      c12 = dequeueIfHead(c12, event.value);
    }
  }

  const updated: ChainConfig = { state: move.state, stack: move.stack, ledgerValue };
  const next: GlobalConfig = {
    a1: onA1 ? updated : config.a1,
    a2: onA1 ? config.a2 : updated,
    c12,
    c21,
  };
  const invariant = checkInvariant(next);

  return {
    config: next,
    rulesApplied: move.rulesApplied,
    invariant,
    isUnsafe: next.a1.state === "qT" || next.a2.state === "qT" || !invariant.holds,
  };
}
