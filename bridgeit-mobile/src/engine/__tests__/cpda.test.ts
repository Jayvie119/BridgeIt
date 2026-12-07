import { describe, expect, it } from "vitest";
import { parseTrace } from "../parser";
import { SCENARIOS, type ScenarioId } from "../scenarios";
import { normalizeBound, verifyBridgeTrace } from "../verifier";

function run(id: ScenarioId) {
  const scenario = SCENARIOS.find((candidate) => candidate.id === id);
  if (!scenario) throw new Error(`missing scenario ${id}`);
  return verifyBridgeTrace(scenario.trace, scenario.boundK);
}

describe("SDD.md §8 formal properties", () => {
  it("1. Normal Transfer ends in qF on both chains with L = M = 5 and C12 = ε", () => {
    const result = run("normal-transfer");
    expect(result.verdict).toBe("SAFE_UNDER_BOUND_K");
    expect(result.allFinalized).toBe(true);
    expect(result.finalConfig).toEqual({
      a1: { state: "qF", stack: ["Z0"], ledgerValue: 5 },
      a2: { state: "qF", stack: ["Z0"], ledgerValue: 5 },
      c12: [],
      c21: [],
    });
    expect(result.contextSwitchesUsed).toBe(3);
  });

  it("2. Flash-Loan Nesting matches Table 5.4", () => {
    const result = run("flash-loan-nesting");
    expect(result.steps.map((step) => step.rulesApplied)).toEqual([
      ["δ1"],
      ["δ2"],
      ["δ3", "δ4"],
      ["δ5"],
      ["δ1"],
      ["δ5"],
      ["δ6", "δ7"],
      ["δ6", "δ7"],
    ]);
    expect(result.steps.map((step) => step.after.a1.stack.join(" "))).toEqual([
      "A Z0",
      "A S Z0",
      "A Z0",
      "A Z0",
      "A Z0",
      "A Z0",
      "Z0",
      "Z0",
    ]);
    expect(result.steps.map((step) => step.after.c12)).toEqual([[], [], [], [5], [5], [], [], []]);
    expect(result.steps.every((step) => step.invariant.holds)).toBe(true);
    expect(result.verdict).toBe("SAFE_UNDER_BOUND_K");
    expect(result.allFinalized).toBe(true);
    expect(result.contextSwitchesUsed).toBe(5);
  });

  it("3. Reentrancy Attack fires δ6, δ8 into qT with S S Z0", () => {
    const result = run("reentrancy-attack");
    expect(result.verdict).toBe("VIOLATION");
    expect(result.violationKind).toBe("REENTRANCY");
    expect(result.violatingStep?.stepIndex).toBe(4);
    expect(result.violatingStep?.rulesApplied).toEqual(["δ6", "δ8"]);
    expect(result.violatingStep?.after.a1).toEqual({
      state: "qT",
      stack: ["S", "S", "Z0"],
      ledgerValue: 0,
    });
    expect(result.steps).toHaveLength(4);
  });

  it("4. Double Mint fails Inv at L = 5, M = 10, C12 = ε", () => {
    const result = run("unbacked-mint");
    expect(result.verdict).toBe("VIOLATION");
    expect(result.violationKind).toBe("VALUE_CONSERVATION");
    expect(result.violatingStep?.stepIndex).toBe(5);
    expect(result.violatingStep?.invariant).toEqual({
      locked: 5,
      minted: 10,
      inTransit: 0,
      holds: false,
    });
  });

  it("5. FIFO ordering: an out-of-order recv does not consume the C12 head", () => {
    const result = verifyBridgeTrace("A1 call\nA1 send(3)\nA1 send(5)\nA2 call\nA2 recv(5)");
    expect(result.verdict).toBe("VIOLATION");
    expect(result.violationKind).toBe("VALUE_CONSERVATION");
    expect(result.finalConfig.c12).toEqual([3, 5]);
    expect(result.finalConfig.a2.ledgerValue).toBe(5);
  });

  it("6. Bound k stops before exceeding the budget and reports unchecked events", () => {
    const result = verifyBridgeTrace("A1 call\nA2 call\nA1 send(5)\nA2 recv(5)", 1);
    expect(result.verdict).toBe("SAFE_UNDER_BOUND_K");
    expect(result.boundReached).toBe(true);
    expect(result.contextSwitchesUsed).toBe(1);
    expect(result.steps).toHaveLength(2);
    expect(result.uncheckedEvents).toBe(2);
    expect(result.allFinalized).toBe(false);
  });

  it("7. Parser rejects bad input with exact 1-based line numbers", () => {
    const trace = [
      "# header",
      "A3 call",
      "",
      "A1 jump",
      "A1 send(-1)",
      "A2 recv(abc)",
      "A1 send(0)",
      "A1 send",
      "A1 recv(1e999)",
      "A1",
    ].join("\n");
    const result = verifyBridgeTrace(trace);
    expect(result.verdict).toBe("PARSE_ERROR");
    expect(result.parseErrors.map((error) => error.lineNumber)).toEqual([2, 4, 5, 6, 7, 8, 9, 10]);
    expect(result.steps).toHaveLength(0);
  });

  it("8. Unlisted transitions trap immediately", () => {
    const result = verifyBridgeTrace("A1 fin");
    expect(result.verdict).toBe("VIOLATION");
    expect(result.violationKind).toBe("INVALID_TRANSITION");
    expect(result.violatingStep?.rulesApplied).toEqual(["TRAP"]);
    expect(result.finalConfig.a1).toEqual({ state: "qT", stack: ["Z0"], ledgerValue: 0 });
  });
});

describe("input contract", () => {
  it("accepts case-insensitive keywords and both comment styles, keeping line numbers", () => {
    const { events, errors } = parseTrace("// c\r\n\r\na1 CALL # x\r\nA1 Send( 2.5 ) // y");
    expect(errors).toEqual([]);
    expect(events).toEqual([
      { chain: "A1", kind: "call", lineNumber: 3, source: "a1 CALL" },
      { chain: "A1", kind: "send", value: 2.5, lineNumber: 4, source: "A1 Send( 2.5 )" },
    ]);
  });

  it("treats an empty trace as a parse error", () => {
    expect(verifyBridgeTrace("  \n# only a comment").verdict).toBe("PARSE_ERROR");
  });

  it("clamps bound k to [1, 20] with default 6", () => {
    expect([0, 1, 7.9, 99, Number.NaN].map(normalizeBound)).toEqual([1, 1, 7, 20, 6]);
    expect(verifyBridgeTrace("A1 call").boundK).toBe(6);
  });

  it("uses only c21 for A2 send / A1 recv and leaves L and M untouched", () => {
    const result = verifyBridgeTrace("A2 call\nA2 send(4)\nA1 call\nA1 recv(4)");
    expect(result.steps[1]?.after.c21).toEqual([4]);
    expect(result.finalConfig.c21).toEqual([]);
    expect(result.finalConfig.a1.ledgerValue).toBe(0);
    expect(result.finalConfig.a2.ledgerValue).toBe(0);
  });

  it("tolerates floating-point sums within 1e-9", () => {
    const trace = "A1 call\nA1 send(0.1)\nA1 send(0.2)\nA2 call\nA2 recv(0.1)\nA2 recv(0.2)";
    expect(verifyBridgeTrace(trace).verdict).toBe("SAFE_UNDER_BOUND_K");
  });
});
