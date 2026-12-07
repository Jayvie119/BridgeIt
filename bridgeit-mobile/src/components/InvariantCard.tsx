import { StyleSheet, Text, View } from "react-native";
import type { InvariantStatus } from "../engine/types";
import { card, colors, radii, spacing, typography } from "../theme/tokens";
import { PulseOnChange } from "./Motion";

/** Hides binary floating-point noise such as 0.30000000000000004. */
export function formatAmount(value: number): string {
  return String(Number(value.toPrecision(12)));
}

export function formatEquation({ locked, minted, inTransit, holds }: InvariantStatus): string {
  return `${formatAmount(locked)} ${holds ? "=" : "≠"} ${formatAmount(minted)} + ${formatAmount(inTransit)}`;
}

export function StatusPill({ holds }: { readonly holds: boolean }) {
  return (
    <View style={[styles.pill, holds ? styles.pillHolds : styles.pillViolated]}>
      <Text style={[styles.pillText, { color: holds ? colors.safeText : colors.trapText }]}>
        {holds ? "HOLDS" : "VIOLATED"}
      </Text>
    </View>
  );
}

export function InvariantCard({ invariant }: { readonly invariant: InvariantStatus }) {
  return (
    <View style={[styles.container, !invariant.holds && { borderColor: colors.trapBorder }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Inv: L = M + ΣC12</Text>
        <StatusPill holds={invariant.holds} />
      </View>
      <PulseOnChange signature={formatEquation(invariant)}>
        <Text style={[styles.equation, !invariant.holds && { color: colors.trapText }]}>
          {formatEquation(invariant)}
        </Text>
      </PulseOnChange>
      <Text style={styles.legend}>
        L locked {formatAmount(invariant.locked)} · M minted {formatAmount(invariant.minted)} · ΣC12 in transit{" "}
        {formatAmount(invariant.inTransit)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { ...card, gap: spacing.sm },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  title: { ...typography.cardTitle, color: colors.inkBody },
  equation: { ...typography.metricLarge, color: colors.inkPrimary },
  legend: { ...typography.bodyDefault, color: colors.inkSecondary, fontVariant: ["tabular-nums"] },
  pill: { borderWidth: 1, borderRadius: radii.pill, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  pillHolds: { backgroundColor: colors.safeBg, borderColor: colors.safeBorder },
  pillViolated: { backgroundColor: colors.trapBg, borderColor: colors.trapBorder },
  pillText: typography.labelMicro,
});
