import type { EventKind, PdaState, RuleId, Stack } from "./types";

export interface PdaMove {
  readonly state: PdaState;
  readonly stack: Stack;
  readonly rulesApplied: readonly RuleId[];
}

export interface TransitionRule {
  readonly id: RuleId;
  readonly formula: string;
  readonly meaning: string;
}

/** SDD.md §3.3 (Table 5.3), for display. Behaviour lives in `stepPda`. */
export const TRANSITION_RULES: readonly TransitionRule[] = [
  { id: "δ1", formula: "δ(q0, call, Z0) = (qR, A Z0)", meaning: "First call: push an ACTIVE frame over Z0." },
  { id: "δ2", formula: "δ(qR, call, A) = (qR, A S)", meaning: "Nested call: caller becomes SUSPENDED; push a new ACTIVE frame." },
  { id: "δ3", formula: "δ(qR, ret, A) = (qR, ε)", meaning: "Call returns: pop the top ACTIVE frame." },
  { id: "δ4", formula: "δ(qR, ε, S) = (qR, A)", meaning: "ε-move: resume the SUSPENDED caller to ACTIVE." },
  { id: "δ5", formula: "δ(qR, send|recv, A) = (qR, A)", meaning: "Value/message event under an ACTIVE frame; stack unchanged." },
  { id: "δ6", formula: "δ(qR, fin, A) = (qC, ε)", meaning: "Finalize request: pop the ACTIVE frame and inspect the one below." },
  { id: "δ7", formula: "δ(qC, ε, Z0) = (qF, Z0)", meaning: "No suspended ancestor remains: safe final state." },
  { id: "δ8", formula: "δ(qC, ε, S) = (qT, S)", meaning: "A suspended ancestor remains: TRAP (reentrancy)." },
  { id: "TRAP", formula: "unlisted (q, a, X) → (qT, X)", meaning: "Implicit trap: malformed lifecycle order." },
];

function trap(stack: Stack, prior: readonly RuleId[] = []): PdaMove {
  return { state: "qT", stack, rulesApplied: [...prior, "TRAP"] };
}

/**
 * One atomic DPDA move: the input-consuming rule followed by its ε-closure
 * (δ4 after δ3; δ7 or δ8 after δ6). The input stack is never mutated.
 */
export function stepPda(state: PdaState, stack: Stack, input: EventKind): PdaMove {
  const top = stack[0];

  if (state === "q0" && input === "call" && top === "Z0") {
    return { state: "qR", stack: ["A", ...stack], rulesApplied: ["δ1"] };
  }

  if (state !== "qR" || top !== "A") return trap(stack);

  const rest = stack.slice(1);

  switch (input) {
    case "call":
      return { state: "qR", stack: ["A", "S", ...rest], rulesApplied: ["δ2"] };

    case "ret":
      return rest[0] === "S"
        ? { state: "qR", stack: ["A", ...rest.slice(1)], rulesApplied: ["δ3", "δ4"] }
        : { state: "qR", stack: rest, rulesApplied: ["δ3"] };

    case "send":
    case "recv":
      return { state: "qR", stack, rulesApplied: ["δ5"] };

    case "fin":
      if (rest[0] === "Z0") return { state: "qF", stack: rest, rulesApplied: ["δ6", "δ7"] };
      if (rest[0] === "S") return { state: "qT", stack: rest, rulesApplied: ["δ6", "δ8"] };
      return trap(rest, ["δ6"]);
  }
}
