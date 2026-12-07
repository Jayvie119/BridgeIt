# `AGENTS.md` — Repository Guardrails & Engineering Contract

**Project:** BridgeIt — Cross-Chain Bridge Verification Application  
**Architecture:** Offline Communicating Pushdown Automata (CPDA) Engine + React Native (Expo) / Web UI  
**Reference Specs:** `SDD.md` (Functional & Formal Spec) · `design.md` (Kamino-Inspired Dark UI/UX Spec)  
**Academic Context:** COSC 302 — Automata and Language Theory (PUP-CCIS, BSCS 3-5)

---

## 1. Prime Directive & Authority Hierarchy

Any autonomous coding agent operating in this repository MUST treat **`SDD.md`** and **`design.md`** as binding specifications. When resolving implementation decisions, follow this strict precedence order:

1. **Formal Correctness & Invariants (`SDD.md` §2–§4):** Mathematical accuracy of the CPDA model, deterministic transitions ($\delta_1$–$\delta_8$), FIFO channel ordering, and value conservation ($L = M + \sum C_{12}$) override all convenience shortcuts.
2. **Architectural Boundaries (`SDD.md` §1, §5):** Pure TypeScript engine isolation (`src/engine/`) and strict TypeScript compiler safety.
3. **UI/UX Design Tokens & Layout (`design.md` §1–§5):** Kamino-inspired obsidian-navy dark mode, directional hero gradients, inverted white primary CTAs, and tabular numeric typography.

**Hard Prohibition:** Do NOT invent new trace keywords, alter transition rule IDs ($\delta_1$–$\delta_8$), introduce live blockchain RPC/network calls, or revert the UI to a light theme.

---

## 2. Canonical Input–Process–Output (IPO) Contract

Every feature, refactor, or test written in this repository must preserve the system's core IPO pipeline:

### 2.1 INPUT
1. **Bridge Transaction Trace (`traceText: string`):**
   - Line-oriented DSL where each executable line matches `<CHAIN> <EVENT>` (case-insensitive for chain and keyword).
   - Valid `<CHAIN>`: `A1` (source escrow chain) or `A2` (destination minting chain).
   - Valid `<EVENT>`: `call`, `ret`, `send(v)`, `recv(v)`, or `fin`, where `v` is a strictly positive finite number (`v > 0`).
   - Comments (`# ...` or `// ...`) and blank lines are ignored while preserving exact 1-based line numbers.
2. **Context-Switch Bound (`boundK: number`):**
   - Integer clamped to `[1, 20]` (default: `6`). Sets the maximum exploration budget of context switches.

### 2.2 PROCESS (4-Stage Offline Pipeline)
1. **Parse (`src/engine/parser.ts`):** Tokenizes lines into typed `BridgeEvent[]` symbols of $\Sigma$. Any syntax error, zero/negative amount, or empty trace halts execution and produces line-indexed `ParseError[]` diagnostics.
2. **Simulate Local PDAs (`src/engine/pda.ts`):** Executes each chain ($A_1, A_2$) as a deterministic Pushdown Automaton over states $Q = \{q_0, q_R, q_C, q_F, q_T\}$ and stack alphabet $\Gamma = \{Z_0, A, S\}$ using rules $\delta_1$–$\delta_8$, atomic $arepsilon$-closures ($\delta_4, \delta_7, \delta_8$), and implicit `TRAP` transitions.
3. **Update Global CPDA & Accounting (`src/engine/cpda.ts`):** Evolves global configuration $(\langle p_1, lpha_1, L angle, \langle p_2, lpha_2, M angle, w_{12}, w_{21})$, updates FIFO relayer queues $C_{12}$ and $C_{21}$, and checks the value-conservation invariant $Inv: L = M + \sum_{m \in w_{12}} m$ after every step.
4. **Enforce Bounded Reachability (`src/engine/verifier.ts`):** Counts `CHAIN_SWITCH` (`+1` when switching between `A1` and `A2`) and `FRAME_SWITCH` (`+1` when $\delta_2$ suspends `A -> S` or $\delta_4$ resumes `S -> A`). Halts cleanly if `contextSwitchesUsed + switchesAdded > boundK`, or halts immediately upon any `VIOLATION`.

### 2.3 OUTPUT
1. **Verification Verdict (`VerificationResult`):**
   - `SAFE_UNDER_BOUND_K`: No chain entered $q_T$ and $Inv$ held across all steps explored within bound $k$.
   - `VIOLATION`: Emitted immediately when $p_1 = q_T$, $p_2 = q_T$, or $L 
eq M + \sum C_{12}$, accompanied by the exact `violatingStep` and `steps[]` counterexample prefix.
   - `PARSE_ERROR`: Emitted when input trace syntax is invalid, listing exact 1-based line numbers.
2. **Step-by-Step Telemetry (`TraceStep[]`):** Full before/after snapshots of states, stacks, FIFO queues, rules fired, context switches consumed, and invariant equations for visual scrubbing in `InspectorScreen` and `ModelScreen`.

---

## 3. Repository Structure & Module Boundaries

Agents MUST respect this exact directory layout and dependency graph:

```text
bridgeit-mobile/
├── App.tsx                       # Single source of truth state store & adaptive shell
├── app.json                      # Expo config (bundleIdentifier: edu.pup.ccis.bridgeit)
├── package.json                  # Expo ~52, React 18.3, RN 0.76, react-native-svg, vitest
├── tsconfig.json                 # strict: true, noUncheckedIndexedAccess: true, exactOptionalPropertyTypes: true
└── src/
    ├── engine/                   # [PURE TYPESCRIPT ZONE — ZERO UI/NATIVE IMPORTS]
    │   ├── types.ts              # Immutable data contracts & formal union types
    │   ├── parser.ts             # Line-based Trace DSL parser
    │   ├── pda.ts                # Deterministic rules δ1–δ8 + ε-closure + implicit TRAP
    │   ├── cpda.ts               # Global configuration transitions, FIFO C12/C21, Inv check
    │   ├── verifier.ts           # Context-switch bounded verification engine
    │   ├── scenarios.ts          # 4 canonical scenarios (Normal, Flash-Loan, Reentrancy, Double Mint)
    │   └── __tests__/
    │       └── cpda.test.ts      # Formal unit test suite (minimum 8 required tests)
    ├── theme/
    │   └── tokens.ts             # Kamino-inspired dark-mode color, typography, spacing & radii tokens
    ├── components/
    │   ├── AnnouncementStrip.tsx # Top status bar with 4x4 blue dot-matrix icon & quick actions
    │   ├── VerdictBanner.tsx     # Kamino directional gradient hero card + white primary CTA
    │   ├── TelemetryGrid.tsx     # 3-column feature cards (A1, A2, Inv) with 4x9 corner dot-matrix
    │   ├── StackVisualizer.tsx   # Top-at-top vertical stack frame visualizer (A / S / Z0)
    │   ├── ChannelQueueView.tsx  # FIFO queue renderer for C12 and C21 with HEAD badge
    │   ├── InvariantCard.tsx     # Live formula card: Inv: L = M + ΣC12 (HOLDS / VIOLATED)
    │   └── TransitionDiagram.tsx # react-native-svg state diagram (q0, qR, qC, qF, qT)
    └── screens/
        ├── VerifierScreen.tsx    # Scenario cards, syntax-tinted DSL editor, quick chips, bound k stepper
        ├── InspectorScreen.tsx   # Step scrubber (|< < > >|), dual stacks, queues, invariant, trace list
        └── ModelScreen.tsx       # Formal 7-tuple summary, interactive SVG diagram, δ1–δ8 rule table
```

### Strict Dependency Rules
- `src/engine/*` **CANNOT** import from `src/theme/*`, `src/components/*`, `src/screens/*`, `react`, `react-native`, `expo`, or `node:*` built-ins.
- `src/components/*` and `src/screens/*` **CANNOT** mutate `GlobalConfig` or `VerificationResult` objects; all engine types are `readonly`.
- `App.tsx` owns state (`selectedScenarioId`, `traceText`, `boundK`, `activeTab`, `stepIndex`) and computes `useMemo(() => verifyBridgeTrace(traceText, boundK), [traceText, boundK])`.

---

## 4. Formal Engine Invariants & Mathematical Guardrails (`SDD.md`)

When modifying `src/engine/`, agents MUST verify every rule below:

1. **Stack Orientation (Top-at-Left):**
   - Index `0` is ALWAYS the top of the stack. Initial stack is `["Z0"]`.
   - Nested call (`δ2`) transforms top `"A"` into `["A", "S"]` (pushing new active `"A"` above suspended `"S"`).
   - Return (`δ3`) pops index `0` (`"A"`), and if the new index `0` is `"S"`, rule `δ4` MUST fire **within the same atomic step** to convert `"S"` back to `"A"`.
   - Finalize (`δ6`) pops index `0` (`"A"`) and enters `"qC"`. Within the **same atomic step**, if the new index `0` is `"Z0"`, rule `δ7` transitions to `"qF"`; if the new index `0` is `"S"`, rule `δ8` transitions to `"qT"` (reentrancy trap).
2. **Deterministic Transition Table ($\delta_1$–$\delta_8$):**
   - Any `(state, input, stackTop)` triple not explicitly covered by $\delta_1$–$\delta_8$ MUST transition to `state: "qT"` with rule `"TRAP"` and leave the stack unchanged.
3. **FIFO Channel & Ledger Rules:**
   - `A1 send(v)`: `a1.ledgerValue += v`, append `v` to the end of `c12`.
   - `A2 recv(v)`: `a2.ledgerValue += v`. Dequeue `c12[0]` **only if** `c12.length > 0 && c12[0] === v`. If `c12` is empty or `c12[0] !== v`, do NOT modify `c12` (this intentionally exposes unbacked/out-of-order mints to the invariant check).
   - `A2 send(v)` / `A1 recv(v)`: Operate on `c21` only; do NOT alter `L` (`a1.ledgerValue`) or `M` (`a2.ledgerValue`).
4. **Value-Conservation Invariant ($Inv$):**
   - `inTransit = c12.reduce((sum, v) => sum + v, 0)`
   - `holds = Math.abs(locked - (minted + inTransit)) <= 1e-9`
   - `isUnsafe = (a1.state === "qT" || a2.state === "qT" || !invariant.holds)`
5. **Context-Switch Accounting:**
   - Add `+1` (`CHAIN_SWITCH`) if `lastChain !== null && event.chain !== lastChain`.
   - Add `+1` (`FRAME_SWITCH`) if `rulesApplied.includes("δ2") || rulesApplied.includes("δ4")`.
   - If `contextSwitchesUsed + switchesAdded > boundK`, halt **before** applying the event, set `boundReached = true`, and return `SAFE_UNDER_BOUND_K`.

---

## 5. UI/UX & Styling Guardrails (`design.md` — Kamino Aesthetic)

All UI work under `src/theme/`, `src/components/`, and `src/screens/` MUST adhere to these visual rules:

1. **Dark-Mode Obsidian Palette Only:**
   - Root background: `#0B0E14` (`bgCanvas`). Navigation rail / tab bar: `#0E121A` (`bgSidebar`).
   - Primary cards: `#131823` (`bgSurface`) with `1px solid #1F2737` (`borderSubtle`) hairline borders. Do NOT use heavy drop shadows or light/white card backgrounds.
   - Recessed code wells & queue tracks: `#0F131C` (`bgSubtle`).
2. **Hero Card Directional Gradient & White CTA:**
   - `VerdictBanner` uses a directional gradient (`#141C2B` → `#172A54` → `#1E40AF` for idle/safe; `#131823` → `#3F1219` → `#991B1B` for `VIOLATION`; `#131823` → `#3B260E` → `#B45309` for `PARSE_ERROR`).
   - Primary action buttons MUST use solid `#FFFFFF` background with `#0B0E14` bold text (`8px` border radius).
3. **Kamino Telemetry Cards & Dot-Matrix Accents:**
   - Display $A_1$, $A_2$, and $Inv$ in a 3-column summary grid on wide screens (responsive stack/carousel on mobile), featuring subtle `4×9` dot-matrix SVG corner accents (`#3B82F6` at `22%` opacity).
4. **Adaptive Dual Shell:**
   - Viewport `>= 768px`: Render Kamino's `76px` left vertical icon-over-label rail (`Verify`, `Inspector`, `Model`) + `56px` top utility bar with centered command/search pill (`Ctrl+K`) and right `Bound k` pill.
   - Viewport `< 768px`: Render compact top safe-area header with `Bound k` stepper + 3-tab bottom navigation bar.
5. **Typography & Accessibility:**
   - Apply `fontVariant: ["tabular-nums"]` to all step indices, context-switch counts, and token values (`L`, `M`, `ΣC12`) to prevent layout jitter while scrubbing.
   - Enforce minimum `44×44px` touch targets on all buttons and steppers.
   - Never rely on color alone: always pair semantic colors with explicit labels (`HOLDS`, `VIOLATED`, `ACTIVE`, `SUSPENDED`, `TRAP`, `HEAD`).

---

## 6. Mandatory Verification Gates (Before Task Completion)

An agent MUST execute and pass both commands before declaring any task complete:

```bash
npm run typecheck   # Must exit 0 (tsc --noEmit under strict mode)
npm test            # Must exit 0 (all >= 8 Vitest formal property tests passing)
```

### Canonical Scenarios Regression Checklist
Never alter or break the expected outcomes of the 4 built-in scenarios in `src/engine/scenarios.ts`:
1. **`normal-transfer`:** `SAFE_UNDER_BOUND_K`, `allFinalized: true`, `L = 5, M = 5, C12 = []`, `3` context switches.
2. **`flash-loan-nesting`:** `SAFE_UNDER_BOUND_K`, suspends via `δ2` and resumes via `δ3, δ4`, `5` context switches.
3. **`reentrancy-attack`:** `VIOLATION` at Step 4 via `δ6, δ8` into `qT` with `S` frames remaining on stack.
4. **`unbacked-mint`:** `VIOLATION` at Step 5 when second `A2 recv(5)` finds `C12` empty (`5 != 10 + 0`).

---

## 7. Anti-Patterns & Forbidden Actions

- **DO NOT** import `react-native` or `expo` inside `src/engine/`.
- **DO NOT** use `any`, `@ts-ignore`, `@ts-expect-error`, or non-null assertions (`!`) that bypass `noUncheckedIndexedAccess`.
- **DO NOT** introduce asynchronous network requests, Web3 providers (`ethers`, `viem`, `web3`), or `Math.random()`.
- **DO NOT** mutate arrays in place (`.push()`, `.shift()`, `.pop()`) on `GlobalConfig` state; always return new immutable arrays (`[...arr, item]`, `arr.slice(1)`).
- **DO NOT** omit the `stepIndex = 0` initial configuration ($C_0$) in `InspectorScreen`; users must be able to scrub back to Step 0 before any event executes.
