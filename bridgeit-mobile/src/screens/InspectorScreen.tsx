import { Pressable, StyleSheet, Text, View } from "react-native";
import { ChannelQueueView } from "../components/ChannelQueueView";
import { InvariantCard } from "../components/InvariantCard";
import { FadeIn } from "../components/Motion";
import { StackVisualizer } from "../components/StackVisualizer";
import { checkInvariant } from "../engine/cpda";
import type { TraceStep, VerificationResult } from "../engine/types";
import { card, colors, layout, radii, spacing, typography } from "../theme/tokens";

function TransportButton({
  glyph,
  name,
  disabled,
  onPress,
}: {
  readonly glyph: string;
  readonly name: string;
  readonly disabled: boolean;
  readonly onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={styles.transportButton}
    >
      <Text style={[styles.glyph, disabled && { color: colors.inkGutter }]}>{glyph}</Text>
    </Pressable>
  );
}

function LogRow({
  index,
  step,
  selected,
  onPress,
}: {
  readonly index: number;
  readonly step: TraceStep | null;
  readonly selected: boolean;
  readonly onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.row, selected && styles.rowSelected]}
    >
      <Text style={styles.rowIndex}>{index}</Text>
      <View style={styles.rowBody}>
        <Text style={styles.rowEvent}>{step ? step.event.source : "C₀ · initial configuration"}</Text>
        <Text style={styles.rowDetail}>
          {step
            ? `${step.rulesApplied.join(", ")} · A1 (${step.after.a1.state}, ${step.after.a1.stack.join(" ")}) · A2 (${step.after.a2.state}, ${step.after.a2.stack.join(" ")})`
            : "A1 (q0, Z0) · A2 (q0, Z0) · C₁₂ ε · C₂₁ ε"}
        </Text>
      </View>
      {step?.isUnsafe ? <Text style={styles.unsafe}>UNSAFE</Text> : null}
    </Pressable>
  );
}

interface InspectorScreenProps {
  readonly result: VerificationResult;
  readonly stepIndex: number;
  readonly onChangeStep: (next: number) => void;
}

export function InspectorScreen({ result, stepIndex, onChangeStep }: InspectorScreenProps) {
  const total = result.steps.length;
  const step = result.steps[stepIndex - 1] ?? null;
  const config = step ? step.after : result.initialConfig;
  const switches = step ? step.contextSwitchesUsed : 0;

  return (
    <>
      <View style={styles.transport}>
        <TransportButton glyph="|<" name="First step" disabled={stepIndex === 0} onPress={() => onChangeStep(0)} />
        <TransportButton
          glyph="<"
          name="Previous step"
          disabled={stepIndex === 0}
          onPress={() => onChangeStep(stepIndex - 1)}
        />
        <View style={styles.readout} accessibilityLiveRegion="polite">
          <Text style={styles.readoutText}>
            Step {stepIndex} of {total}
          </Text>
          <Text style={styles.readoutMeta}>
            Switches: {switches} / {result.boundK}
          </Text>
        </View>
        <TransportButton
          glyph=">"
          name="Next step"
          disabled={stepIndex >= total}
          onPress={() => onChangeStep(stepIndex + 1)}
        />
        <TransportButton
          glyph=">|"
          name="Last step"
          disabled={stepIndex >= total}
          onPress={() => onChangeStep(total)}
        />
      </View>

      {result.verdict === "PARSE_ERROR" ? (
        <Text style={[styles.notice, styles.noticeWarn]}>
          PARSE ERROR: fix the trace on the Verify tab to generate steps.
        </Text>
      ) : null}
      {step?.isUnsafe ? (
        <Text style={[styles.notice, styles.noticeTrap]}>
          VIOLATION: counterexample ends at step {step.stepIndex} ({step.event.source}).
        </Text>
      ) : null}
      {result.boundReached ? (
        <Text style={[styles.notice, styles.noticeWarn]}>
          Bound k = {result.boundK} reached: {result.uncheckedEvents} event(s) not checked.
        </Text>
      ) : null}

      <View style={styles.eventCard}>
        <FadeIn key={stepIndex} offset={8} duration={220} style={styles.eventBody}>
          <Text style={styles.eventText}>{step ? step.event.source : "Initial configuration C₀"}</Text>
          <Text style={styles.rowDetail}>
            {step
              ? `Line ${step.event.lineNumber} · Rules ${step.rulesApplied.join(", ")}${step.switches.length > 0 ? ` · ${step.switches.join(" + ")}` : ""}`
              : "No event executed yet."}
          </Text>
        </FadeIn>
      </View>

      <StackVisualizer a1={config.a1} a2={config.a2} />
      <ChannelQueueView c12={config.c12} c21={config.c21} />
      <InvariantCard invariant={checkInvariant(config)} />

      <Text style={styles.heading}>Trace Steps</Text>
      <View style={styles.log}>
        <LogRow index={0} step={null} selected={stepIndex === 0} onPress={() => onChangeStep(0)} />
        {result.steps.map((entry) => (
          <LogRow
            key={entry.stepIndex}
            index={entry.stepIndex}
            step={entry}
            selected={entry.stepIndex === stepIndex}
            onPress={() => onChangeStep(entry.stepIndex)}
          />
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  transport: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    width: "100%",
    maxWidth: 520,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.lg,
    padding: spacing.xs,
  },
  transportButton: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
  },
  glyph: { ...typography.codeTrace, fontWeight: "700", color: colors.inkPrimary },
  readout: { flex: 1, alignItems: "center" },
  readoutText: { ...typography.cardTitle, color: colors.inkPrimary, fontVariant: ["tabular-nums"] },
  readoutMeta: { fontSize: 12, color: colors.inkSecondary, fontVariant: ["tabular-nums"] },
  notice: { ...typography.bodyDefault, borderWidth: 1, borderRadius: radii.md, padding: spacing.md },
  noticeTrap: { color: colors.trapText, backgroundColor: colors.trapBg, borderColor: colors.trapBorder },
  noticeWarn: { color: colors.warnText, backgroundColor: colors.warnBg, borderColor: colors.warnBorder },
  eventCard: card,
  eventBody: { gap: spacing.xs },
  eventText: { ...typography.metricLarge, color: colors.inkPrimary },
  heading: { ...typography.headingSection, color: colors.inkPrimary },
  log: { ...card, padding: 0, overflow: "hidden" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: layout.touchTarget,
    paddingVertical: spacing.sm,
    paddingRight: spacing.md,
    paddingLeft: spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: "transparent",
    borderBottomWidth: 1,
    borderBottomColor: colors.borderRow,
  },
  rowSelected: { backgroundColor: colors.bgSurfaceElevated, borderLeftColor: colors.brandBlueMid },
  rowIndex: { ...typography.codeTabular, color: colors.inkSecondary, minWidth: 22 },
  rowBody: { flex: 1 },
  rowEvent: { ...typography.codeTrace, color: colors.inkPrimary },
  rowDetail: { fontSize: 12, lineHeight: 17, color: colors.inkSecondary, fontVariant: ["tabular-nums"] },
  unsafe: { ...typography.labelMicro, color: colors.trapText },
});
