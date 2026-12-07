import { applyGlobalMove, INITIAL_CONFIG } from "./cpda";
import { parseTrace } from "./parser";
import type {
  ChainId,
  RuleId,
  SwitchKind,
  TraceStep,
  VerificationResult,
  ViolationKind,
} from "./types";

export const MIN_BOUND = 1;
export const MAX_BOUND = 20;
export const DEFAULT_BOUND = 6;

export function normalizeBound(boundK: number): number {
  if (!Number.isFinite(boundK)) return DEFAULT_BOUND;
  return Math.min(MAX_BOUND, Math.max(MIN_BOUND, Math.trunc(boundK)));
}

function classify(rules: readonly RuleId[]): ViolationKind {
  if (rules.includes("δ8")) return "REENTRANCY";
  if (rules.includes("TRAP")) return "INVALID_TRANSITION";
  return "VALUE_CONSERVATION";
}

/** Context-switch bounded verification of a single trace (SDD.md §5). */
export function verifyBridgeTrace(
  traceText: string,
  requestedBoundK: number = DEFAULT_BOUND,
): VerificationResult {
  const boundK = normalizeBound(requestedBoundK);
  const { events, errors } = parseTrace(traceText);

  const base = {
    boundK,
    initialConfig: INITIAL_CONFIG,
    finalConfig: INITIAL_CONFIG,
    steps: [],
    violatingStep: null,
    violationKind: null,
    parseErrors: errors,
    contextSwitchesUsed: 0,
    boundReached: false,
    totalEvents: events.length,
    uncheckedEvents: events.length,
    allFinalized: false,
  };

  if (errors.length > 0) return { ...base, verdict: "PARSE_ERROR" };

  const steps: TraceStep[] = [];
  let config = INITIAL_CONFIG;
  let contextSwitchesUsed = 0;
  let lastChain: ChainId | null = null;
  let boundReached = false;

  for (const event of events) {
    const outcome = applyGlobalMove(config, event);

    const switches: SwitchKind[] = [];
    if (lastChain !== null && lastChain !== event.chain) switches.push("CHAIN_SWITCH");
    if (outcome.rulesApplied.includes("δ2") || outcome.rulesApplied.includes("δ4")) {
      switches.push("FRAME_SWITCH");
    }

    // The bound is checked before the move is committed.
    if (contextSwitchesUsed + switches.length > boundK) {
      boundReached = true;
      break;
    }

    contextSwitchesUsed += switches.length;
    const step: TraceStep = {
      stepIndex: steps.length + 1,
      event,
      rulesApplied: outcome.rulesApplied,
      before: config,
      after: outcome.config,
      invariant: outcome.invariant,
      switches,
      contextSwitchesUsed,
      isUnsafe: outcome.isUnsafe,
    };
    steps.push(step);
    config = outcome.config;
    lastChain = event.chain;

    if (outcome.isUnsafe) {
      return {
        ...base,
        verdict: "VIOLATION",
        finalConfig: config,
        steps,
        violatingStep: step,
        violationKind: classify(outcome.rulesApplied),
        contextSwitchesUsed,
        uncheckedEvents: events.length - steps.length,
      };
    }
  }

  return {
    ...base,
    verdict: "SAFE_UNDER_BOUND_K",
    finalConfig: config,
    steps,
    contextSwitchesUsed,
    boundReached,
    uncheckedEvents: events.length - steps.length,
    allFinalized: !boundReached && config.a1.state === "qF" && config.a2.state === "qF",
  };
}
