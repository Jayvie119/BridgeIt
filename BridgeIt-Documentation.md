# BridgeIt: Complete Project Documentation

**Project Title:** BridgeIt: A Communicating Pushdown Automata Framework for Formally Verifying Reentrancy Safety and Value Conservation in Asynchronous Cross-Chain Bridges  
**Course:** COSC 302 — Automata and Language Theory (A.Y. 2026–2027)  
**Institution:** Polytechnic University of the Philippines — Sta. Mesa, College of Computer and Information Sciences  
**Section:** BSCS 3-5  
**Authors:** De Osio, Ella P. · Enorme, Jayvie Lorenz G. · Tisoy, Stiffany F. · Tugalon, Sean Christian Mhel P.  
**Instructor:** Prof. Ria A. Sagum

---

## 1. Executive Summary

Cross-chain bridges allow users to transfer digital assets between independent blockchains through a **lock-and-mint** workflow: value $v$ is locked in an escrow contract on the source chain, a relayer delivers a message asynchronously across networks, and the destination chain mints an equal amount of wrapped tokens. Two classes of execution-level defects repeatedly compromise bridges:

1. **Reentrancy:** Nested contract calls (flash loans, multicalls, and callbacks) allow an external contract to re-enter the bridge before an earlier frame finishes updating state. Because nested calls are also legitimate DeFi behavior, a sound verifier must distinguish safe call-return nesting from unsafe reentrant finalization.
2. **Asynchronous Delivery & Double Minting:** Independent blockchains share no global clock. Messages in transit belong to neither chain's settled balance until delivered, creating windows for duplicate or unbacked mints.

**BridgeIt** models a two-chain lock-and-mint bridge as a **Communicating Pushdown Automata (CPDA)** system $S = (A_1, A_2, C_{12}, C_{21}, Inv)$ and executes **bounded verification** up to $k$ context switches. Given a bridge scenario trace, BridgeIt runs completely offline (zero gas cost) and reports either:

- **`SAFE UNDER BOUND k`** — no unsafe global configuration was reached within $k$ context switches, or
- **`VIOLATION`** — together with the exact **counterexample trace** identifying the step, rule, stack frames, and invariant mismatch that caused the violation.

---

## 2. Theoretical Foundation

BridgeIt synthesizes three primary academic sources in formal language theory and verification:

| Source | Contribution | Application in BridgeIt |
|---|---|---|
| **Hopcroft, Motwani, & Ullman (2006)** — *Introduction to Automata Theory, Languages, and Computation* (Ch. 5/6) | Formal PDA 7-tuple, transition relation $\delta(q, a, Z)$, instantaneous descriptions ($\vdash$), acceptance by final state. | Single-chain automaton $A_i$, stack top written at the left, deterministic transition rules $\delta_1$–$\delta_8$. |
| **Heußner, Leroux, Muscholl, & Sutre (2012)** — *Reachability analysis of communicating pushdown systems* | Communicating Pushdown Systems (CPDS) with independent stacks and FIFO channels; undecidability of unrestricted reachability. | Global system $S = (A_1, A_2, C_{12}, C_{21}, Inv)$, global configuration tuple, and bounded reachability parameter $k$. |
| **Marić, Scholz, & Subotić (2025)** — *Formal verification of a fail-safe cross-chain bridge* | Explicit FIFO relayer queue model tracking in-flight messages in global accounting. | Channel $C_{12}$ and value-conservation invariant $Inv$ counting locked, minted, and in-transit funds while adding per-chain PDA stacks. |

Bounding context switches by $k$ follows **Bouajjani et al. (2018)** and **Lange & Yoshida (2019)**, restoring decidability for asynchronous communicating automata within realistic EVM gas and call-depth limits.

---

## 3. Formal CPDA Specification

### 3.1 Single-Chain Pushdown Automaton $A_i$

Each blockchain ($A_1$ = source chain, $A_2$ = destination chain) is modeled by the deterministic PDA 7-tuple:

$$A_i = (Q, \Sigma, \Gamma, \delta, q_0, Z_0, F), \quad i \in \{1, 2\}$$

| Component | Definition | Meaning in BridgeIt |
|---|---|---|
| $Q$ | $\{q_0, q_R, q_C, q_F, q_T\}$ | `q0` idle, `qR` running, `qC` checking finalize request, `qF` final (safe), `qT` trap (unsafe) |
| $\Sigma$ | $\{\text{call}, \text{ret}, \text{send}(v), \text{recv}(v), \text{fin}\}$ | Contract call, return, source lock/enqueue $v$, destination dequeue/mint $v$, finalize request |
| $\Gamma$ | $\{Z_0, A, S\}$ | `Z0` stack bottom marker, `A` ACTIVE call frame, `S` SUSPENDED caller frame |
| $q_0, Z_0, F$ | $q_0$, $Z_0$, $F = \{q_F\}$ | Initial state, bottom stack symbol, accepting (safe) final state |

### 3.2 Stack Frame Semantics

Stack contents are written **top-at-left** (e.g., `A S Z0` means `A` is on top of the stack, `S` is immediately beneath it, and `Z0` is at the bottom):

- Only the currently executing top frame is marked **`A`** (ACTIVE).
- When an active contract initiates a nested call (`call`), its own frame transitions to **`S`** (SUSPENDED) and a fresh **`A`** frame is pushed above it (`A` $\to$ `A S`).
- When a nested call finishes (`ret`), its **`A`** frame is popped ($\varepsilon$), and the deterministic $\varepsilon$-move $\delta_4$ immediately restores the exposed **`S`** frame back to **`A`**.

### 3.3 Deterministic Transition Function $\delta$ (Table 5.3)

| Rule | Transition | Meaning |
|---|---|---|
| $\delta_1$ | $\delta(q_0, \text{call}, Z_0) = \{(q_R, A\,Z_0)\}$ | First call: push an ACTIVE frame over $Z_0$. |
| $\delta_2$ | $\delta(q_R, \text{call}, A) = \{(q_R, A\,S)\}$ | Nested call: caller becomes SUSPENDED ($S$); push new ACTIVE ($A$). |
| $\delta_3$ | $\delta(q_R, \text{ret}, A) = \{(q_R, \varepsilon)\}$ | Call returns: pop the top ACTIVE frame. |
| $\delta_4$ | $\delta(q_R, \varepsilon, S) = \{(q_R, A)\}$ | Automatic $\varepsilon$-move: resume SUSPENDED caller to ACTIVE. |
| $\delta_5$ | $\delta(q_R, x, A) = \{(q_R, A)\},\; x \in \{\text{send}, \text{recv}\}$ | Value/message event under ACTIVE frame; stack unchanged. |
| $\delta_6$ | $\delta(q_R, \text{fin}, A) = \{(q_C, \varepsilon)\}$ | Finalize request: pop ACTIVE frame and inspect the frame below. |
| $\delta_7$ | $\delta(q_C, \varepsilon, Z_0) = \{(q_F, Z_0)\}$ | No suspended ancestor remains ($Z_0$ exposed): safe final state $q_F$. |
| $\delta_8$ | $\delta(q_C, \varepsilon, S) = \{(q_T, S)\}$ | Suspended ancestor ($S$) remains on stack: enter TRAP state $q_T$. |
| **Implicit TRAP** | Any unlisted $(q, a, X)$ $\to$ $(q_T, X)$ | Malformed lifecycle order (e.g., `fin` from `q0`, `send` while idle) traps immediately. |

**Determinism Guarantee:** No `(state, stack_top)` pair in Table 5.3 has both an $\varepsilon$-move and a symbol-consuming move, and every defined transition maps to a singleton set. Thus $A_i$ is a deterministic PDA (DPDA).

### 3.4 Global Configuration & FIFO Channels

The full cross-chain bridge system is:

$$S = (A_1, A_2, C_{12}, C_{21}, Inv)$$

A **global configuration** is the tuple:

$$\big(\langle p_1, \alpha_1, L \rangle,\; \langle p_2, \alpha_2, M \rangle,\; w_{12},\; w_{21}\big)$$

- **Start configuration:** $(\langle q_0, Z_0, 0 \rangle, \langle q_0, Z_0, 0 \rangle, \varepsilon, \varepsilon)$.
- **`A1 send(v)`:** Increments locked value $L \leftarrow L + v$ and enqueues $v$ at the tail of FIFO queue $C_{12}$.
- **`A2 recv(v)`:** Increments minted value $M \leftarrow M + v$. If the head (leftmost item) of $C_{12}$ equals $v$, that message is dequeued; otherwise $C_{12}$ is unchanged (an unbacked mint).
- **`A2 send(v)` / `A1 recv(v)`:** Enqueues/dequeues return acknowledgement messages on FIFO channel $C_{21}$.

### 3.5 Safety Invariant & Unsafe Configurations

In every reachable global configuration, BridgeIt checks the **value-conservation invariant**:

$$Inv:\quad L = M + \sum_{m \in C_{12}} \text{value}(m)$$

A global configuration is **unsafe** if and only if:
1. $p_1 = q_T$ or $p_2 = q_T$ (reentrancy via $\delta_8$ or invalid transition trap), **or**
2. $Inv$ does not hold ($L \neq M + \sum C_{12}$).

---

## 4. Trace DSL & Parser Specification

BridgeIt parses line-based scenario traces (`src/engine/parser.ts`) into typed events of $\Sigma$:

```text
<CHAIN> <EVENT>   [# optional inline comment]
```

- **`<CHAIN>`:** `A1` (source chain) or `A2` (destination chain), case-insensitive.
- **`<EVENT>`:** `call`, `ret`, `send(v)`, `recv(v)`, or `fin`, where `v` is a finite positive number (`v > 0`).
- **Comments & Blank Lines:** Lines starting with `#` or `//` and empty lines are skipped.
- **Strict Rejection:** Unknown chains, unknown event names, missing arguments, zero/negative values, or non-numeric arguments produce structured `ParseError` records containing the 1-based line number, offending source line, and diagnostic message.

---

## 5. Bounded Verification Algorithm

`verifyBridgeTrace(traceInput, requestedBoundK)` in `src/engine/verifier.ts`:

1. Normalize bound $k$ to `[1, 20]` (default `k = 6`).
2. Parse `traceInput` with `parseTrace`. If any syntax errors exist, return `verdict: "PARSE_ERROR"` with exact line diagnostics.
3. Initialize $C_0 = (\langle q_0, Z_0, 0 \rangle, \langle q_0, Z_0, 0 \rangle, \varepsilon, \varepsilon)$, `contextSwitchesUsed = 0`, `lastChain = null`.
4. For each parsed event $e_i$:
   - Compute `outcome = applyGlobalMove(currentConfig, e_i)`.
   - Count context switches added by $e_i$:
     - **Chain switch (`CHAIN_SWITCH`):** `+1` when `lastChain !== null && lastChain !== e_i.chain`.
     - **Frame switch (`FRAME_SWITCH`):** `+1` when $\delta_2$ (`A -> S`) or $\delta_4$ (`S -> A`) fires.
   - If `contextSwitchesUsed + switchesAdded > k`, stop before applying $e_i$, mark `boundReached = true`, and return `SAFE_UNDER_BOUND_K` (noting how many events remained beyond bound $k$).
   - Otherwise commit the move, append the `TraceStep`, and check `outcome.isUnsafe`.
   - If `isUnsafe`, halt immediately and return `verdict: "VIOLATION"` with the complete `steps` prefix as the **counterexample trace**.
5. If all events complete with no violation within $k$, return `verdict: "SAFE_UNDER_BOUND_K"`.

---

## 6. Canonical Scenarios & Verification Traces

### Scenario 1: Normal Transfer (`SAFE UNDER BOUND 6`)
- `A1 call` $\to$ `A1 send(5)` $\to$ `A2 call` $\to$ `A2 recv(5)` $\to$ `A1 fin` $\to$ `A2 fin`
- Outcome: Both $A_1$ and $A_2$ reach $q_F$ with stacks `[Z0]`, $L = 5$, $M = 5$, $C_{12} = \varepsilon$, 3 context switches used.

### Scenario 2: Flash-Loan Nesting — Table 5.4 (`SAFE UNDER BOUND 6`)

| Step | Event | Rules | $A_1$ | $A_2$ | $C_{12}$ | $L$ | $M$ | $Inv$ |
|---|---|---|---|---|---|---|---|---|
| 1 | `A1 call` | $\delta_1$ | `(qR, A Z0)` | `(q0, Z0)` | $\varepsilon$ | 0 | 0 | `0 = 0 + 0` |
| 2 | `A1 call` (nested) | $\delta_2$ | `(qR, A S Z0)` | `(q0, Z0)` | $\varepsilon$ | 0 | 0 | `0 = 0 + 0` |
| 3 | `A1 ret` | $\delta_3, \delta_4$ | `(qR, A Z0)` | `(q0, Z0)` | $\varepsilon$ | 0 | 0 | `0 = 0 + 0` |
| 4 | `A1 send(5)` | $\delta_5$ | `(qR, A Z0)` | `(q0, Z0)` | `[5]` | 5 | 0 | `5 = 0 + 5` |
| 5 | `A2 call` | $\delta_1$ | `(qR, A Z0)` | `(qR, A Z0)` | `[5]` | 5 | 0 | `5 = 0 + 5` |
| 6 | `A2 recv(5)` | $\delta_5$ | `(qR, A Z0)` | `(qR, A Z0)` | $\varepsilon$ | 5 | 5 | `5 = 5 + 0` |
| 7 | `A1 fin` | $\delta_6, \delta_7$ | `(qF, Z0)` | `(qR, A Z0)` | $\varepsilon$ | 5 | 5 | `5 = 5 + 0` |
| 8 | `A2 fin` | $\delta_6, \delta_7$ | `(qF, Z0)` | `(qF, Z0)` | $\varepsilon$ | 5 | 5 | `SAFE` |

### Scenario 3: Reentrancy Attack — Section 5.2.6 (`VIOLATION`)
- `A1 call` (`A Z0`) $\to$ `A1 call` (`A S Z0`) $\to$ `A1 call` (`A S S Z0`) $\to$ `A1 fin`
- At Step 4, $\delta_6$ pops `A` entering `qC` with `S S Z0` remaining; $\delta_8$ immediately transitions to `(qT, S S Z0)`.
- Verdict: **`VIOLATION (REENTRANCY)`** with 4-step counterexample trace.

### Scenario 4: Double Mint Attack — Section 5.2.6 (`VIOLATION`)
- `A1 call` $\to$ `A1 send(5)` (`L=5, C12=[5]`) $\to$ `A2 call` $\to$ `A2 recv(5)` (`M=5, C12=ε`) $\to$ `A2 recv(5)` (`M=10, C12=ε`)
- At Step 5, `C12` is empty so `recv(5)` mints 5 unbacked tokens. $Inv$ evaluates `5 ≠ 10 + 0`.
- Verdict: **`VIOLATION (VALUE_CONSERVATION)`** with 5-step counterexample trace.

---

## 7. Mobile Application Module Reference

| File | Responsibility |
|---|---|
| `src/engine/types.ts` | Formal TypeScript types for PDA states, stack symbols, global configurations, trace steps, and verification results. |
| `src/engine/parser.ts` | Trace Parser converting scenario text lines into $\Sigma$ events and reporting line-indexed parse errors. |
| `src/engine/pda.ts` | Deterministic transition function $\delta_1$–$\delta_8$, automatic $\varepsilon$-closure ($\delta_4, \delta_7, \delta_8$), and implicit TRAP handling. |
| `src/engine/cpda.ts` | Global CPDA state transitions ($\vdash$), FIFO channels $C_{12}$ and $C_{21}$, and value-conservation check $Inv$. |
| `src/engine/verifier.ts` | $k$-bounded verification loop, context-switch accounting, and counterexample generation. |
| `src/engine/scenarios.ts` | The four canonical scenarios required by Table 5.5 of the proposal. |
| `src/screens/VerifierScreen.tsx` | Scenario preset picker, bound $k$ stepper, quick-insert event chips, custom trace editor, and verdict banner. |
| `src/screens/InspectorScreen.tsx` | Step-by-step scrubber, dual PDA stack visualizers ($A_1, A_2$), FIFO queue monitor ($C_{12}, C_{21}$), live $Inv$ card, and global configuration trace table. |
| `src/screens/ModelScreen.tsx` | Formal 7-tuple summary, SVG transition diagram (Figure 5.2), and transition table $\delta_1$–$\delta_8$ with active-rule highlighting. |

---

## 8. Automated Test Suite Summary

The included Vitest test suite (`src/engine/__tests__/cpda.test.ts`) verifies 8 core properties (all 8 passing under strict TypeScript compilation):

1. Normal Transfer terminates safely in `qF` on both chains with $L = M = 5$ and $C_{12} = \varepsilon$.
2. Table 5.4 Flash-Loan Nesting produces exact intermediate stacks (`A S Z0` $\to$ `A Z0` via $\delta_3, \delta_4$) and reaches `qF`.
3. Reentrancy Attack triggers $\delta_6, \delta_8$ into `qT` with stack `S S Z0`.
4. Double Mint Attack fails $Inv$ at `L = 5, M = 10, C12 = ε`.
5. FIFO channel ordering catches out-of-order `recv` against head of $C_{12}$.
6. Bound $k$ stops verification at $k$ context switches and reports remaining unchecked events.
7. Trace Parser rejects unknown chains, unknown events, and negative/non-numeric values with exact line numbers.
8. Unlisted PDA transitions (e.g., `A1 fin` from `q0`) immediately trap to `qT`.

---

## 9. Scope & Limitations

- **Two-Chain Execution Safety Only:** Models lock-and-mint execution safety between $A_1$ and $A_2$. Consensus attacks, validator-key compromise (such as the Ronin hack), signature forgery, and relayer software bugs are outside scope.
- **Offline Pre-Execution Analysis:** BridgeIt inspects scenario traces offline and does not connect to live blockchain RPC nodes or spend gas.
- **Bounded Soundness:** Because unrestricted reachability in communicating pushdown systems is undecidable (Heußner et al., 2012), `SAFE UNDER BOUND k` guarantees no violation exists within $k$ context switches, not beyond $k$.

---

## 10. References

- Bouajjani, A. et al. (2018). *k-synchronizability and reachability over k-synchronous asynchronous computations.*
- Heußner, A., Leroux, J., Muscholl, A., & Sutre, G. (2012). *Reachability analysis of communicating pushdown systems.* Logical Methods in Computer Science, 8.
- Hopcroft, J. E., Motwani, R., & Ullman, J. D. (2006). *Introduction to Automata Theory, Languages, and Computation* (3rd ed.). Addison-Wesley.
- Lange, J., & Yoshida, N. (2019). *Verifying asynchronous interactions via communicating session automata.* CAV 2019, Springer.
- Marić, F., Scholz, B., & Subotić, P. (2025). *Formal verification of a fail-safe cross-chain bridge.* FMBC.
- Zhang, M., Zhang, X., Zhang, Y., & Lin, Z. (2024). *Security of cross-chain bridges: Attack surfaces, defenses, and open problems.* RAID 2024.
