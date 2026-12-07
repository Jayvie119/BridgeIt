import { StyleSheet, Text, View } from "react-native";
import { TransitionDiagram } from "../components/TransitionDiagram";
import { TRANSITION_RULES } from "../engine/pda";
import type { VerificationResult } from "../engine/types";
import { card, colors, radii, spacing, typography } from "../theme/tokens";

const TUPLE: readonly (readonly [string, string])[] = [
  ["Q", "{ q0, qR, qC, qF, qT }"],
  ["Σ", "{ call, ret, send(v), recv(v), fin }"],
  ["Γ", "{ Z0, A, S }"],
  ["δ", "δ1–δ8 below, plus implicit TRAP"],
  ["q0", "initial state"],
  ["Z0", "bottom stack symbol"],
  ["F", "{ qF }"],
];

interface ModelScreenProps {
  readonly result: VerificationResult;
  readonly stepIndex: number;
}

export function ModelScreen({ result, stepIndex }: ModelScreenProps) {
  const step = result.steps[stepIndex - 1] ?? null;
  const config = step ? step.after : result.initialConfig;
  const activeRules = step ? step.rulesApplied : [];

  return (
    <>
      <View style={styles.spec}>
        <Text style={styles.heading}>Formal Model</Text>
        <Text style={styles.formula}>Aᵢ = (Q, Σ, Γ, δ, q0, Z0, F), i ∈ {"{1, 2}"}</Text>
        {TUPLE.map(([symbol, definition]) => (
          <View key={symbol} style={styles.tupleRow}>
            <Text style={styles.symbol}>{symbol}</Text>
            <Text style={styles.definition}>{definition}</Text>
          </View>
        ))}
        <Text style={styles.formula}>S = (A₁, A₂, C₁₂, C₂₁, Inv) · Inv: L = M + ΣC₁₂</Text>
        <Text style={styles.note}>Stacks are written top-at-left. A is ACTIVE, S is SUSPENDED.</Text>
      </View>

      <Text style={styles.heading}>
        {step ? `Step ${step.stepIndex}: ${step.event.chain} ${step.event.kind}` : "Step 0: initial configuration"}
      </Text>
      <TransitionDiagram a1State={config.a1.state} a2State={config.a2.state} activeRules={activeRules} />

      <Text style={styles.heading}>Transition Rules</Text>
      <View style={styles.table}>
        {TRANSITION_RULES.map((rule) => {
          const active = activeRules.includes(rule.id);
          return (
            <View key={rule.id} style={[styles.rule, active && styles.ruleActive]}>
              <Text style={styles.ruleId}>{rule.id}</Text>
              <View style={styles.ruleBody}>
                <Text style={styles.ruleFormula}>{rule.formula}</Text>
                <Text style={styles.note}>{rule.meaning}</Text>
              </View>
              {active ? <Text style={styles.fired}>FIRED</Text> : null}
            </View>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  spec: { ...card, gap: spacing.sm },
  heading: { ...typography.headingSection, color: colors.inkPrimary },
  formula: { ...typography.codeTrace, color: colors.brandBlueLight },
  tupleRow: { flexDirection: "row", gap: spacing.md },
  symbol: { ...typography.codeTrace, color: colors.inkPrimary, width: 28 },
  definition: { ...typography.codeTrace, color: colors.inkSecondary, flex: 1 },
  note: { ...typography.bodyDefault, color: colors.inkSecondary },
  table: { ...card, padding: 0, borderRadius: radii.lg, overflow: "hidden" },
  rule: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: "transparent",
    borderBottomWidth: 1,
    borderBottomColor: colors.borderRow,
  },
  ruleActive: { backgroundColor: colors.bgSurfaceElevated, borderLeftColor: colors.brandBlueMid },
  ruleId: { ...typography.codeTrace, color: colors.inkPrimary, width: 40 },
  ruleBody: { flex: 1, gap: 2 },
  ruleFormula: { ...typography.codeTrace, color: colors.inkPrimary },
  fired: { ...typography.labelMicro, color: colors.brandBlueLight },
});
