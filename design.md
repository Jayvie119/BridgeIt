# UI/UX Design Specification (`design.md`): BridgeIt

**Design System Inspiration:** Kamino Finance (`kamino.com`) — Institutional Dark-Mode DeFi & Formal Telemetry Aesthetic  
**Target Product:** BridgeIt — Offline Communicating Pushdown Automata (CPDA) Cross-Chain Bridge Verifier  
**Platforms:** React Native (Expo iOS & Android) + Responsive Web Preview  
**Course / Team:** COSC 302 — Automata and Language Theory (PUP-CCIS, BSCS 3-5)  

---

## 1. Visual Philosophy & Design Direction

BridgeIt adapts the high-contrast, spartan, institutional dark-mode aesthetic of **Kamino Finance** into a formal verification and automata telemetry interface. Rather than looking like an academic toy or a cluttered developer console, BridgeIt treats cross-chain security verification with the visual rigor of a modern institutional DeFi risk terminal:

1. **Deep Obsidian-Navy Canvas:** Eliminates visual glare and maximizes contrast for real-time call stacks, FIFO relayer queues, and formal state transitions.
2. **Directional Royal-Blue Focal Glow:** Uses Kamino's signature diagonal royal-blue gradient (`#161E2E` → `#17274D` → `#1D4ED8`) exclusively on the primary verification hero card to anchor visual attention, shifting semantically to deep emerald (`#064E3B` → `#15803D`) on `SAFE UNDER BOUND k` or deep crimson (`#450A0A` → `#B91C1C`) on `VIOLATION`.
3. **High-Contrast Inverted Primary CTAs:** Primary actions use solid crisp white (`#FFFFFF`) surfaces with deep obsidian ink (`#0B0E14`) and compact iconography—standing out unmistakably against dark slate cards.
4. **Architectural Hairline Borders & Dot-Matrix Accents:** Cards are separated by `1px` low-opacity borders (`rgba(255, 255, 255, 0.08)`) rather than heavy drop shadows, enriched with Kamino-style subtle corner dot-matrix grids (`4×10` micro-dots) that reinforce the mathematical, state-machine precision of the CPDA engine.
5. **Tabular Precision for Formal Telemetry:** All state labels (`q0`, `qR`, `qC`, `qF`, `qT`), stack frames (`A`, `S`, `Z0`), context-switch counters (`k`), and invariant equations (`L = M + ΣC12`) render in tabular monospace with zero layout shift during step scrubbing.

---

## 2. Design Tokens (`src/theme/tokens.ts`)

Replace any light-mode defaults with the following Kamino-inspired dark palette and spatial tokens. Every token is calibrated for WCAG AAA/AA contrast on dark surfaces.

### 2.1 Color System

```typescript
export const colors = {
  // Core Canvas & Surfaces (Kamino Midnight Slate)
  bgCanvas: "#0B0E14",          // Root screen background (obsidian navy)
  bgSidebar: "#0E121A",         // Left navigation rail & bottom tab bar
  bgSurface: "#131823",         // Primary card & panel surface
  bgSurfaceElevated: "#19202E", // Hover state, active nav pill, modal surface
  bgSubtle: "#0F131C",          // Recessed trace DSL editor & stack/queue tracks

  // Borders & Dividers
  borderSubtle: "#1F2737",      // Default 1px card & divider hairline
  borderStrong: "#2E3A4F",      // Focused input, stepper controls, active card border
  borderAccent: "rgba(96, 165, 250, 0.28)", // Hero card subtle blue rim

  // Typography Ink
  inkPrimary: "#F8FAFC",        // Crisp white headlines, active labels, key metrics
  inkSecondary: "#94A3B8",      // Muted slate subtitles, descriptions, inactive tabs
  inkMuted: "#64748B",          // Line numbers, keyboard hints (Ctrl+K), empty ε labels
  inkInverted: "#0B0E14",       // Text on solid white CTA buttons

  // Primary Brand & Hero Gradient (Kamino Royal Blue)
  brandBlue: "#2563EB",
  brandBlueLight: "#60A5FA",
  heroGradientStart: "#141C2B",
  heroGradientMid: "#172A54",
  heroGradientEnd: "#1E40AF",

  // High-Contrast Action Buttons
  ctaPrimaryBg: "#FFFFFF",
  ctaPrimaryText: "#0B0E14",
  ctaSecondaryBg: "rgba(255, 255, 255, 0.06)",
  ctaSecondaryBorder: "rgba(255, 255, 255, 0.12)",
  ctaSecondaryText: "#F8FAFC",

  // Semantic Verification Verdicts
  safe: "#22C55E",
  safeText: "#4ADE80",
  safeBg: "rgba(21, 128, 61, 0.16)",
  safeBorder: "rgba(34, 197, 94, 0.35)",

  trap: "#EF4444",
  trapText: "#F87171",
  trapBg: "rgba(185, 28, 28, 0.18)",
  trapBorder: "rgba(239, 68, 68, 0.38)",

  warn: "#F59E0B",
  warnText: "#FBBF24",
  warnBg: "rgba(180, 83, 9, 0.18)",
  warnBorder: "rgba(245, 158, 11, 0.38)",

  // Chain & Stack Frame Semantic Tokens
  chainA1: "#6366F1",           // Indigo-violet for Source Chain A1
  chainA1Bg: "rgba(99, 102, 241, 0.14)",
  chainA1Border: "rgba(99, 102, 241, 0.35)",

  chainA2: "#38BDF8",           // Cyan-sky for Destination Chain A2
  chainA2Bg: "rgba(56, 189, 248, 0.14)",
  chainA2Border: "rgba(56, 189, 248, 0.35)",

  frameActiveBg: "#1D4ED8",     // ACTIVE (A) stack frame fill
  frameActiveBorder: "#60A5FA",
  frameActiveText: "#FFFFFF",

  frameSuspendedBg: "rgba(217, 119, 6, 0.22)", // SUSPENDED (S) caller frame fill
  frameSuspendedBorder: "#F59E0B",
  frameSuspendedText: "#FCD34D",

  frameBottomBg: "#1E2533",     // Bottom marker (Z0) fill
  frameBottomBorder: "#334155",
  frameBottomText: "#94A3B8",
} as const;
```

### 2.2 Typography Scale & Rules

| Token | Font Family | Size / Line Height | Weight | Tracking | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `displayHero` | System Sans / Inter | `26px` / `32px` | `700` (Bold) | `-0.4px` | Hero card title (`Verify Cross-Chain Trace`) |
| `metricLarge` | System Sans / Inter | `22px` / `28px` | `700` (Bold) | `-0.3px` | Kamino-style telemetry callouts (`SAFE`, `5 = 0 + 5`, `3 / 6 k`) |
| `headingSection` | System Sans / Inter | `16px` / `22px` | `600` (SemiBold) | `-0.2px` | Section headers (`Live CPDA Telemetry`, `Canonical Scenarios`) |
| `cardTitle` | System Sans / Inter | `14px` / `20px` | `600` (SemiBold) | `0px` | Card headers, scenario names, chain titles |
| `bodyDefault` | System Sans / Inter | `13px` / `19px` | `400` (Regular) | `0px` | Scenario summaries, rule explanations, status banners |
| `labelMicro` | System Sans / Inter | `11px` / `14px` | `600` (SemiBold) | `0.6px` | Uppercase badges (`HOLDS`, `VIOLATED`, `HEAD`, `ACTIVE`) |
| `codeTrace` | Monospace / JetBrains Mono | `13px` / `20px` | `500` (Medium) | `0px` | Trace DSL editor lines (`A1 send(5)`), transition rules (`δ8`) |
| `codeTabular` | Monospace / JetBrains Mono | `12px` / `16px` | `700` (Bold) | `0.2px` | Stack chips (`A`, `S`, `Z0`), state badges (`qR`, `qT`), queue values |

*Mandatory CSS / RN Numeric Rule:* All numeric counters (`k`, `L`, `M`, `ΣC12`, step indices) MUST use `fontVariant: ["tabular-nums"]` so stepping through traces never causes horizontal jitter.

### 2.3 Spacing, Radii & Elevation

```typescript
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const radii = {
  sm: 6,    // Stack frame chips, keyboard shortcut badges, inline tags
  md: 8,    // Primary white CTA buttons, secondary ghost buttons, search pill
  lg: 12,   // Announcement strip, nested sub-panels, trace editor box
  xl: 16,   // Hero banner card, telemetry feature cards, modal sheets
  pill: 999 // Status badges (HOLDS / VIOLATED), chain pills (A1 / A2)
} as const;
```

---

## 3. Navigation & Responsive Shell Architecture

BridgeIt implements Kamino's **Dual-Shell Adaptive Navigation** so the exact same design language works seamlessly on both mobile devices (Expo iOS/Android) and wide desktop/browser viewports:

### 3.1 Desktop / Tablet Shell (`width >= 768px`)
1. **Left Vertical Navigation Rail (`76px` fixed width, `#0E121A`, `1px` right border `#1F2737`):**
   - **Top Brand Mark:** Minimalist white geometric BridgeIt monogram (`28×28px`, two interlocking nodes representing $A_1 \leftrightarrow A_2$).
   - **Primary Navigation Items (Vertical icon-over-label stack, `56×56px` touch target, `10px` radius):**
     - `Verify` (Shield/Check icon — maps to Kamino `Home`)
     - `Inspector` (Layers/Stack icon — maps to Kamino `Earn` / portfolio breakdown)
     - `Model` (GitBranch/Automata graph icon — maps to Kamino `Multiply` / protocol mechanics)
   - **Active Item Styling:** `#19202E` rounded square fill, `#FFFFFF` crisp icon and `11px` SemiBold label. Inactive items use `#64748B` icon and `#94A3B8` label.
2. **Top Utility Header (`56px` height, `#0B0E14`, `1px` bottom border `#1F2737`):**
   - **Center Command Pill (`max-width: 380px`):** Recessed `#131823` surface, `1px solid #1F2737`, `8px` radius, magnifying glass icon, placeholder `"Jump to scenario or rule…"` and right-aligned `Ctrl+K` badge (`#1E2636` pill, `10px` `#94A3B8`).
   - **Right Status Action Pill:** Compact dark pill button (`#131823`, `1px solid #2E3A4F`, `8px` radius) displaying live bound budget `Bound k = 6 ⌄` or quick-run status.

### 3.2 Mobile Shell (`width < 768px`, React Native / Expo)
1. **Compact Safe-Area Top Bar (`52px` height):**
   - Left: BridgeIt white geometric monogram + `"BridgeIt"` (`16px` Bold `#F8FAFC`) + `"OFFLINE CPDA"` micro-badge (`#19202E`, `#60A5FA` text).
   - Right: Compact Bound `k` stepper pill (`[ − | k=6 | + ]`).
2. **Bottom Tab Bar (`64px` + safe-area inset, `#0E121A`, `1px` top border `#1F2737`):**
   - 3 tabs (`Verify`, `Inspector`, `CPDA Model`) with active pill backdrop (`#19202E`) behind the active icon and `#FFFFFF` label.

---

## 4. Core Component Specifications (Kamino-Adapted)

### 4.1 Context / Telemetry Announcement Strip (Top Bar Banner)
Directly inspired by Kamino's top status bar (*"You're using the new Kamino..."*):
- **Container:** Full-width horizontal banner, `#131823` background, `1px solid #1F2737`, `12px` radius, `12px 16px` padding.
- **Left Element:** `24×24px` 4×4 blue dot-matrix icon (`#3B82F6` / `#60A5FA`).
- **Center Copy:** Single-line status summary in `#E2E8F0` (`13px`), e.g., *"Offline Pre-Execution Mode · Zero gas spent · Scenario: Flash-Loan Nesting"*.
- **Right Actions:**
  - Ghost link button: `"Reset Trace"` (`#94A3B8`, `12px` Medium).
  - Outlined pill button: `"Open Inspector ↗"` (`#19202E` fill, `1px solid #2E3A4F`, `8px` radius, `#F8FAFC` text).

### 4.2 Hero Verification Card (Kamino Focal Gradient Banner)
Directly inspired by Kamino's `"Take control of your wealth"` hero card:
- **Container:** `16px` border radius, `24px 28px` padding, `1px solid rgba(96, 165, 250, 0.25)` border.
- **Dynamic Background Gradient:**
  - **Default / `SAFE_UNDER_BOUND_K`:** `linear-gradient(120deg, #131823 0%, #162647 52%, #1D4ED8 100%)` with subtle radial highlight at top-left.
  - **`VIOLATION`:** `linear-gradient(120deg, #131823 0%, #3F1219 52%, #991B1B 100%)` with `rgba(248, 113, 113, 0.3)` border.
  - **`PARSE_ERROR`:** `linear-gradient(120deg, #131823 0%, #3B260E 52%, #B45309 100%)` with `rgba(251, 191, 36, 0.3)` border.
- **Content Layout:**
  - **Eyebrow Badge:** Small translucent pill (`rgba(255,255,255,0.10)`) showing verdict code (`SAFE UNDER BOUND 6` or `VIOLATION AT STEP 4`).
  - **Headline (`24px` Bold `#FFFFFF`):** Scenario or verdict headline (e.g., `"Transfer Verified Safe"` or `"Reentrancy Trap Triggered (δ8)"`).
  - **Subtitle (`13px` `#CBD5E1`, max 2 lines):** Concise formal explanation (e.g., `"All nested calls resolved cleanly before finalization. Value conserved: 5 = 5 + 0."`).
  - **Primary CTA Button (Kamino Signature White Button):**
    - Solid `#FFFFFF` fill, `#0B0E14` bold text (`13px`), `8px` radius, `10px 18px` padding, left icon (`16px`).
    - Label: `"Inspect Step-by-Step Trace"` (or `"Inspect Counterexample"` on violation).

### 4.3 Live CPDA Telemetry Cards (Kamino 3-Column Feature Grid)
Directly inspired by Kamino's 3-column `"Featured opportunities"` cards (`Earn`, `Borrow`, `Multiply`):
- **Layout:** 3 equal-width cards in a row on desktop/tablet (`14px` gap); horizontal swipeable row or stacked compact cards on narrow phones.
- **Card Anatomy (`#131823` surface, `1px solid #1F2737`, `14px` radius, `18px` padding, `overflow: hidden`):**
  - **Top-Left Icon:** Minimalist `22px` line-art icon in `#94A3B8` (Chain link for $A_1$, Target/Mint for $A_2$, Scale/Shield for $Inv$).
  - **Top-Right Decorative Accent:** Subtle `4×9` dot-matrix SVG pattern (`2px` circles spaced `6px` apart) in `#3B82F6` at `22%` opacity—mirroring the dotted texture on Kamino's opportunity cards.
  - **Card Title (`13px` SemiBold `#E2E8F0`, `margin-top: 24px`):**
    - Card 1: `Source Chain (A₁)`
    - Card 2: `Destination Chain (A₂)`
    - Card 3: `Value Invariant (Inv)`
  - **Kamino-Style Metric Line (`margin-top: 6px`):**
    - Prefix (`12px` `#94A3B8`) + Bold Metric (`18px` Bold `#FFFFFF` tabular) + Suffix (`12px` Italic `#94A3B8`).
    - Example Card 1: `State ` **`qR`** ` · Stack [A, Z0]`
    - Example Card 2: `State ` **`qF`** ` · Minted 5`
    - Example Card 3: `L = M + ΣC₁₂ ` **`5 = 5 + 0`** ` HOLDS` (with `#4ADE80` green or `#F87171` red status tag).

### 4.4 Scenario Selector & Trace DSL Editor (`VerifierScreen.tsx`)
1. **Canonical Scenario Cards (2×2 Grid on Mobile, 4-Column Row on Web):**
   - Each card uses `#131823` surface (`#19202E` with `1px solid #3B82F6` when selected).
   - Displays Scenario Title (`Normal Transfer`, `Flash-Loan Nesting`, `Reentrancy Attack`, `Double / Unbacked Mint`), expected outcome dot (`#22C55E` green dot for safe, `#EF4444` red dot for unsafe), and default bound `k = 6`.
2. **Trace DSL Code Editor:**
   - Recessed `#0F131C` container, `1px solid #1F2737` (`#EF4444` border if `ParseError` exists), `12px` radius.
   - Left gutter with muted line numbers (`1`, `2`, `3`… in `#475569`, `12px` monospace) and inline red error indicator dots on malformed lines.
   - Syntax-tinted monospace input: `A1` highlighted in `#818CF8` (indigo), `A2` in `#38BDF8` (sky), keywords (`call`, `ret`, `send`, `recv`, `fin`) in `#F8FAFC`, comments (`# ...`) in `#64748B`.
3. **Quick-Insert Event Chips:**
   - Horizontal pill bar below the editor (`#19202E` surface, `1px solid #2E3A4F`, `8px` radius, `12px` monospace):
     `+ A1 call` · `+ A1 send(5)` · `+ A2 call` · `+ A2 recv(5)` · `+ A1 fin` · `+ A2 fin`

### 4.5 Step-by-Step Scrubber & Visualizers (`InspectorScreen.tsx`)
1. **Transport Scrubber Bar:**
   - Centered pill control bar (`#131823`, `1px solid #1F2737`, `12px` radius) with 4 tactile icon buttons (`|<`, `<`, `>`, `>|`) and central readout `"Step 4 of 8 · Switches: 2 / 6"`.
2. **Dual Call-Stack Visualizer (`StackVisualizer.tsx`):**
   - Two side-by-side vertical stack columns (`A₁ Source` and `A₂ Destination`) inside `#131823` cards.
   - Each stack frame renders as a horizontal pill block (`height: 34px`, `6px` radius, `6px` vertical gap) with **top-of-stack at the top**:
     - `A` (ACTIVE): `#1D4ED8` fill, `1px solid #60A5FA`, bold white label `"A · ACTIVE"`.
     - `S` (SUSPENDED): `rgba(217, 119, 6, 0.22)` fill, `1px solid #F59E0B`, amber label `"S · SUSPENDED"`.
     - `Z0` (BOTTOM): `#1E2533` fill, `1px solid #334155`, muted slate label `"Z0 · BOTTOM"`.
3. **FIFO Channel Queues (`ChannelQueueView.tsx`):**
   - Horizontal track (`#0F131C`, `8px` radius, `10px` padding) for `C₁₂ (A₁ → A₂)` and `C₂₁ (A₂ → A₁)`.
   - Empty queue displays `ε (empty FIFO queue)` in `#64748B` monospace.
   - Queued messages render as amber-tinted chips (`rgba(245, 158, 11, 0.16)` fill, `#F59E0B` border), with index `0` prefixed by `"HEAD: "`.

### 4.6 Interactive CPDA Automaton Diagram (`ModelScreen.tsx`)
- **SVG Canvas (`react-native-svg`):** Dark slate backdrop (`#0F131C`, `1px solid #1F2737`, `14px` radius).
- **State Nodes (`r = 22px`):**
  - `q0` (Start), `qR` (Running), `qC` (Checking): `#19202E` fill, `1.5px solid #475569` stroke.
  - `qF` (Accepting Safe): Double concentric circle, `1.5px solid #22C55E` stroke.
  - `qT` (Trap Unsafe): Double concentric circle, `1.5px solid #EF4444` stroke.
  - **Active State Highlight:** Glowing `#2563EB` ring (`strokeWidth: 3`) when `q0/qR/qC`, `#22C55E` when `qF`, or `#EF4444` when `qT`.
- **Transition Rule Table ($\delta_1$–$\delta_8$):**
  - Clean Kamino-style list rows separated by `1px solid #1E2636`. The row matching the currently inspected step's `rulesApplied` is highlighted with a subtle blue left accent bar (`3px solid #3B82F6`) and `#19202E` row fill.

---

## 5. Micro-Interactions & UX Motion Guidelines

1. **Instantaneous Memoized Verification:** Editing the trace or tapping `+` / `-` on bound $k$ recomputes `verifyBridgeTrace` synchronously in `< 2ms` with zero loading spinners.
2. **One-Tap Counterexample Jump:** When a trace triggers `VIOLATION`, tapping the hero card's white CTA button automatically sets `stepIndex` to `violatingStep.stepIndex` and switches to the `Inspector` tab so the user immediately sees the exact `S` frame or invariant mismatch that caused the failure.
3. **Rule-to-Diagram Synchronization:** Scrubbing steps in `InspectorScreen` updates the active state and highlighted transition rule in `ModelScreen` simultaneously, allowing students and auditors to cross-reference formal automata rules with live execution state.
4. **Accessibility & Contrast:** All interactive buttons enforce a minimum `44×44px` touch target, all status indicators pair color with explicit text labels (`HOLDS`, `VIOLATED`, `ACTIVE`, `SUSPENDED`, `TRAP`), and all text meets a minimum `4.5:1` contrast ratio against `#0B0E14` and `#131823`.
