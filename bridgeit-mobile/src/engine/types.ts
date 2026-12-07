/**
 * Immutable data contracts for the BridgeIt CPDA engine (SDD.md §3–§5).
 * This module is pure TypeScript: no UI, native, DOM or Node imports.
 */

export type ChainId = "A1" | "A2";

/** Q = { q0, qR, qC, qF, qT } */
export type PdaState = "q0" | "qR" | "qC" | "qF" | "qT";

/** Γ = { Z0, A, S } */
export type StackSymbol = "Z0" | "A" | "S";

/** Top of stack is always index 0. */
export type Stack = readonly StackSymbol[];

export type RuleId =
  | "δ1"
  | "δ2"
  | "δ3"
  | "δ4"
  | "δ5"
  | "δ6"
  | "δ7"
  | "δ8"
  | "TRAP";

/** Σ = { call, ret, send(v), recv(v), fin } */
export type EventKind = "call" | "ret" | "send" | "recv" | "fin";

interface EventBase {
  readonly chain: ChainId;
  /** 1-based line number in the source trace. */
  readonly lineNumber: number;
  /** Source line with comments and surrounding whitespace removed. */
  readonly source: string;
}

export type BridgeEvent =
  | (EventBase & { readonly kind: "call" | "ret" | "fin" })
  | (EventBase & { readonly kind: "send" | "recv"; readonly value: number });

export interface ParseError {
  readonly lineNumber: number;
  readonly line: string;
  readonly message: string;
}

export interface ParseResult {
  readonly events: readonly BridgeEvent[];
  readonly errors: readonly ParseError[];
}

/** ⟨ p, α, ledger ⟩ for one chain. */
export interface ChainConfig {
  readonly state: PdaState;
  readonly stack: Stack;
  /** L (locked) on A1, M (minted) on A2. */
  readonly ledgerValue: number;
}

/** (⟨p1, α1, L⟩, ⟨p2, α2, M⟩, w12, w21). Queue head is index 0. */
export interface GlobalConfig {
  readonly a1: ChainConfig;
  readonly a2: ChainConfig;
  readonly c12: readonly number[];
  readonly c21: readonly number[];
}

/** Inv: L = M + ΣC12 */
export interface InvariantStatus {
  readonly locked: number;
  readonly minted: number;
  readonly inTransit: number;
  readonly holds: boolean;
}

export interface GlobalMoveOutcome {
  readonly config: GlobalConfig;
  readonly rulesApplied: readonly RuleId[];
  readonly invariant: InvariantStatus;
  readonly isUnsafe: boolean;
}

export type SwitchKind = "CHAIN_SWITCH" | "FRAME_SWITCH";

export interface TraceStep {
  /** 1-based; step 0 is the initial configuration C0 and has no TraceStep. */
  readonly stepIndex: number;
  readonly event: BridgeEvent;
  readonly rulesApplied: readonly RuleId[];
  readonly before: GlobalConfig;
  readonly after: GlobalConfig;
  readonly invariant: InvariantStatus;
  readonly switches: readonly SwitchKind[];
  /** Cumulative count after this step. */
  readonly contextSwitchesUsed: number;
  readonly isUnsafe: boolean;
}

export type Verdict = "SAFE_UNDER_BOUND_K" | "VIOLATION" | "PARSE_ERROR";

export type ViolationKind =
  | "REENTRANCY"
  | "INVALID_TRANSITION"
  | "VALUE_CONSERVATION";

export interface VerificationResult {
  readonly verdict: Verdict;
  readonly boundK: number;
  readonly initialConfig: GlobalConfig;
  readonly finalConfig: GlobalConfig;
  readonly steps: readonly TraceStep[];
  readonly violatingStep: TraceStep | null;
  readonly violationKind: ViolationKind | null;
  readonly parseErrors: readonly ParseError[];
  readonly contextSwitchesUsed: number;
  readonly boundReached: boolean;
  readonly totalEvents: number;
  readonly uncheckedEvents: number;
  /** Every event was explored and both chains accept in qF. */
  readonly allFinalized: boolean;
}
