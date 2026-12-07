export type ScenarioId =
  | "normal-transfer"
  | "flash-loan-nesting"
  | "reentrancy-attack"
  | "unbacked-mint";

export interface Scenario {
  readonly id: ScenarioId;
  readonly name: string;
  readonly summary: string;
  readonly expected: "SAFE" | "VIOLATION";
  readonly boundK: number;
  readonly trace: string;
}

export const NORMAL_TRANSFER: Scenario = {
  id: "normal-transfer",
  name: "Normal Transfer",
  summary: "Lock 5 on A1, mint 5 on A2, finalize both.",
  expected: "SAFE",
  boundK: 6,
  trace: [
    "# Lock-and-mint happy path",
    "A1 call",
    "A1 send(5)",
    "A2 call",
    "A2 recv(5)",
    "A1 fin",
    "A2 fin",
  ].join("\n"),
};

export const SCENARIOS: readonly Scenario[] = [
  NORMAL_TRANSFER,
  {
    id: "flash-loan-nesting",
    name: "Flash-Loan Nesting",
    summary: "A nested call returns before finalization.",
    expected: "SAFE",
    boundK: 6,
    trace: [
      "# Table 5.4: legitimate call/return nesting",
      "A1 call",
      "A1 call      # nested",
      "A1 ret",
      "A1 send(5)",
      "A2 call",
      "A2 recv(5)",
      "A1 fin",
      "A2 fin",
    ].join("\n"),
  },
  {
    id: "reentrancy-attack",
    name: "Reentrancy Attack",
    summary: "Finalize while caller frames are suspended.",
    expected: "VIOLATION",
    boundK: 6,
    trace: [
      "# Finalize inside a re-entered frame",
      "A1 call",
      "A1 call      # re-entry",
      "A1 call      # re-entry",
      "A1 fin",
    ].join("\n"),
  },
  {
    id: "unbacked-mint",
    name: "Double / Unbacked Mint",
    summary: "One lock, two mints of the same message.",
    expected: "VIOLATION",
    boundK: 6,
    trace: [
      "# Replay of a single relayed message",
      "A1 call",
      "A1 send(5)",
      "A2 call",
      "A2 recv(5)",
      "A2 recv(5)   # no backing message",
    ].join("\n"),
  },
];
