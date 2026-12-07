/** Auto-playing preview for the landing page, driven by the real engine. */
import { useEffect, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { checkInvariant, INITIAL_CONFIG } from "../engine/cpda";
import { SCENARIOS } from "../engine/scenarios";
import type { ChainConfig, TraceStep } from "../engine/types";
import { verifyBridgeTrace } from "../engine/verifier";
import { card, colors, layout, radii, spacing, typography } from "../theme/tokens";
import { formatAmount, formatEquation, StatusPill } from "./InvariantCard";
import { FadeIn, PressableLift, useLoop, useReducedMotion } from "./Motion";

interface Frame {
  readonly scenario: string;
  readonly step: TraceStep | null;
  readonly total: number;
}

function framesFor(id: string): readonly Frame[] {
  const scenario = SCENARIOS.find((candidate) => candidate.id === id);
  if (!scenario) return [];
  const { steps } = verifyBridgeTrace(scenario.trace, scenario.boundK);
  return [null, ...steps].map((step) => ({ scenario: scenario.name, step, total: steps.length }));
}

const FRAMES: readonly Frame[] = [...framesFor("flash-loan-nesting"), ...framesFor("reentrancy-attack")];
/** A frame with a message in flight, shown when autoplay is off. */
const STILL_FRAME = 4;
const STEP_MS = 1300;
const VERDICT_MS = 2800;
const FRAME_LABEL = { A: "A · ACTIVE", S: "S · SUSPENDED", Z0: "Z0 · BOTTOM" } as const;

function MiniStack({
  title,
  accent,
  chain,
}: {
  readonly title: string;
  readonly accent: string;
  readonly chain: ChainConfig;
}) {
  const trapped = chain.state === "qT";
  return (
    <View style={[styles.chain, trapped && { borderColor: colors.trap }]}>
      <Text style={[styles.chainTitle, { color: accent }]}>{title}</Text>
      <Text style={[styles.state, trapped && { color: colors.trapText }]}>
        {chain.state}
        {trapped ? " · TRAP" : ""}
      </Text>
      <View style={styles.stack}>
        {chain.stack.map((symbol, index) => (
          <FadeIn key={`${chain.stack.length - index}-${symbol}`} offset={-10} duration={260}>
            <View style={[styles.frame, frameStyles[symbol]]}>
              <Text style={[styles.frameText, frameText[symbol]]} numberOfLines={1}>
                {FRAME_LABEL[symbol]}
              </Text>
            </View>
          </FadeIn>
        ))}
      </View>
    </View>
  );
}

/** C12 as a track; a pulse travels A1 → A2 while a message is in flight. */
function Channel({ messages }: { readonly messages: readonly number[] }) {
  const [width, setWidth] = useState(0);
  const progress = useLoop(1100, { rest: 0.5 });
  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [0, Math.max(width - 8, 0)] });
  const busy = messages.length > 0;

  return (
    <View style={styles.channel}>
      <Text style={styles.channelLabel}>C₁₂</Text>
      <View style={styles.wire} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {busy ? <Animated.View style={[styles.packet, { transform: [{ translateX }] }]} /> : null}
      </View>
      <Text style={[styles.channelValue, busy && { color: colors.frameSuspendedText }]}>
        {busy ? `[${messages.map(formatAmount).join(", ")}]` : "ε"}
      </Text>
    </View>
  );
}

export function BridgeDemo() {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(reduced ? STILL_FRAME : 0);
  const [playing, setPlaying] = useState(!reduced);

  useEffect(() => {
    if (reduced) setPlaying(false);
  }, [reduced]);

  useEffect(() => {
    if (!playing) return;
    const step = FRAMES[index]?.step;
    const atEnd = step !== null && step !== undefined && step.stepIndex === FRAMES[index]?.total;
    const timer = setTimeout(() => setIndex((index + 1) % FRAMES.length), atEnd ? VERDICT_MS : STEP_MS);
    return () => clearTimeout(timer);
  }, [index, playing]);

  const current = FRAMES[index];
  if (!current) return null;
  const { step, total, scenario } = current;
  const config = step ? step.after : INITIAL_CONFIG;
  const invariant = checkInvariant(config);

  return (
    <View style={[styles.container, step?.isUnsafe && { borderColor: colors.trapBorder }]}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.scenario}>{scenario}</Text>
          <Text style={styles.meta}>
            Step {step?.stepIndex ?? 0} of {total}
          </Text>
        </View>
        <PressableLift
          accessibilityRole="button"
          accessibilityLabel={playing ? "Pause demo" : "Play demo"}
          onPress={() => setPlaying(!playing)}
          style={styles.control}
        >
          <Text style={styles.controlText}>{playing ? "Pause" : "Play"}</Text>
        </PressableLift>
      </View>

      <View style={styles.eventRow}>
        <Text style={styles.event} numberOfLines={1}>
          {step ? `${step.event.chain} ${step.event.kind}` : "C₀ initial"}
        </Text>
        <Text style={[styles.rules, step?.isUnsafe && { color: colors.trapText }]}>
          {step ? step.rulesApplied.join(", ") : "—"}
        </Text>
      </View>

      <View style={styles.chains}>
        <MiniStack title="A₁ Source" accent={colors.chainA1Text} chain={config.a1} />
        <MiniStack title="A₂ Destination" accent={colors.chainA2} chain={config.a2} />
      </View>

      <Channel messages={config.c12} />

      <View style={styles.footer}>
        <Text style={styles.equation}>{formatEquation(invariant)}</Text>
        {step?.isUnsafe ? <Text style={styles.violation}>VIOLATION</Text> : <StatusPill holds={invariant.holds} />}
      </View>
    </View>
  );
}

const frameStyles = StyleSheet.create({
  A: { backgroundColor: colors.frameActiveBg, borderColor: colors.frameActiveBorder },
  S: { backgroundColor: colors.frameSuspendedBg, borderColor: colors.frameSuspendedBorder },
  Z0: { backgroundColor: colors.frameBottomBg, borderColor: colors.frameBottomBorder },
});

const frameText = StyleSheet.create({
  A: { color: colors.frameActiveText },
  S: { color: colors.frameSuspendedText },
  Z0: { color: colors.frameBottomText },
});

const styles = StyleSheet.create({
  container: { ...card, gap: spacing.md, width: "100%" },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  headerText: { flex: 1 },
  scenario: { ...typography.cardTitle, color: colors.inkPrimary },
  meta: { fontSize: 12, color: colors.inkSecondary, fontVariant: ["tabular-nums"] },
  control: {
    minWidth: 64,
    minHeight: layout.touchTarget,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bgSurfaceElevated,
  },
  controlText: { fontSize: 12, fontWeight: "600", color: colors.inkPrimary },
  eventRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.bgSubtle,
  },
  event: { ...typography.codeTrace, color: colors.inkPrimary },
  rules: { ...typography.codeTrace, color: colors.brandBlueLight },
  chains: { flexDirection: "row", gap: spacing.sm },
  chain: {
    flex: 1,
    padding: spacing.sm,
    gap: spacing.xs,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgSubtle,
  },
  chainTitle: { fontSize: 12, fontWeight: "600" },
  state: { ...typography.codeTabular, color: colors.inkSecondary },
  /* Fixed height for four frames, the deepest stack in the demo traces. */
  stack: { height: 124, justifyContent: "flex-end", gap: 4 },
  frame: { height: 28, borderRadius: radii.sm, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  frameText: { ...typography.codeTabular, fontSize: 11 },
  channel: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  channelLabel: { ...typography.codeTabular, color: colors.inkSecondary },
  wire: { flex: 1, height: 2, backgroundColor: colors.borderStrong, justifyContent: "center" },
  packet: { width: 8, height: 8, borderRadius: radii.pill, backgroundColor: colors.warnText },
  channelValue: { ...typography.codeTabular, color: colors.inkMuted, minWidth: 28, textAlign: "right" },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  equation: { ...typography.metricLarge, color: colors.inkPrimary },
  violation: { ...typography.labelMicro, color: colors.trapText },
});
