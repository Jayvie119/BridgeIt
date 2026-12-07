import { StyleSheet, Text, View } from "react-native";
import type { ChainConfig, StackSymbol } from "../engine/types";
import { card, colors, radii, spacing, typography } from "../theme/tokens";
import { FadeIn } from "./Motion";

const FRAMES: Record<StackSymbol, { label: string; bg: string; border: string; text: string }> = {
  A: { label: "A · ACTIVE", bg: colors.frameActiveBg, border: colors.frameActiveBorder, text: colors.frameActiveText },
  S: {
    label: "S · SUSPENDED",
    bg: colors.frameSuspendedBg,
    border: colors.frameSuspendedBorder,
    text: colors.frameSuspendedText,
  },
  Z0: {
    label: "Z0 · BOTTOM",
    bg: colors.frameBottomBg,
    border: colors.frameBottomBorder,
    text: colors.frameBottomText,
  },
};

function StackColumn({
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
    <View style={[styles.column, trapped && { borderColor: colors.trapBorder }]}>
      <Text style={[styles.title, { color: accent }]}>{title}</Text>
      <Text style={[styles.state, trapped && { color: colors.trapText }]}>
        {chain.state}
        {trapped ? " · TRAP" : ""}
      </Text>
      <View style={styles.track}>
        {/* Index 0 is the top of the stack, so it renders first. */}
        {chain.stack.map((symbol, index) => {
          const frame = FRAMES[symbol];
          return (
            // Keyed by depth and symbol: pushes and A ⇄ S changes drop in.
            <FadeIn key={`${chain.stack.length - index}-${symbol}`} offset={-12} duration={260}>
              <View style={[styles.frame, { backgroundColor: frame.bg, borderColor: frame.border }]}>
                <Text style={[styles.frameText, { color: frame.text }]} numberOfLines={1}>
                  {frame.label}
                </Text>
              </View>
            </FadeIn>
          );
        })}
      </View>
    </View>
  );
}

export function StackVisualizer({ a1, a2 }: { readonly a1: ChainConfig; readonly a2: ChainConfig }) {
  return (
    <View style={styles.row}>
      <StackColumn title="A₁ Source" accent={colors.chainA1Text} chain={a1} />
      <StackColumn title="A₂ Destination" accent={colors.chainA2} chain={a2} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.md, alignItems: "stretch" },
  column: { ...card, flex: 1, padding: spacing.md, gap: spacing.sm },
  title: typography.cardTitle,
  state: { ...typography.codeTabular, color: colors.inkSecondary },
  track: {
    flexGrow: 1,
    justifyContent: "flex-end",
    minHeight: 130,
    gap: 6,
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.bgSubtle,
  },
  frame: { height: 34, borderRadius: radii.sm, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  frameText: typography.codeTabular,
});
