import { StyleSheet, Text, View } from "react-native";
import { card, colors, radii, spacing, typography } from "../theme/tokens";
import { formatAmount } from "./InvariantCard";
import { FadeIn } from "./Motion";

function Queue({ title, messages }: { readonly title: string; readonly messages: readonly number[] }) {
  return (
    <View style={styles.queue}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.track}>
        {messages.length === 0 ? (
          <Text style={styles.empty}>ε (empty FIFO queue)</Text>
        ) : (
          messages.map((value, index) => (
            <FadeIn key={`${index}-${value}`} offset={8} duration={260}>
              <View style={styles.chip}>
                <Text style={styles.chipText}>
                  {index === 0 ? "HEAD: " : ""}
                  {formatAmount(value)}
                </Text>
              </View>
            </FadeIn>
          ))
        )}
      </View>
    </View>
  );
}

export function ChannelQueueView({ c12, c21 }: { readonly c12: readonly number[]; readonly c21: readonly number[] }) {
  return (
    <View style={styles.container}>
      <Queue title="C₁₂ (A₁ → A₂)" messages={c12} />
      <Queue title="C₂₁ (A₂ → A₁)" messages={c21} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { ...card, gap: spacing.md },
  queue: { gap: 6 },
  title: { ...typography.cardTitle, color: colors.inkBody },
  track: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 48,
    padding: 10,
    borderRadius: radii.md,
    backgroundColor: colors.bgSubtle,
  },
  empty: { ...typography.codeTabular, color: colors.inkMuted },
  chip: {
    backgroundColor: colors.queueChipBg,
    borderColor: colors.warn,
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  chipText: { ...typography.codeTabular, color: colors.frameSuspendedText },
});
