import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import type { ChainConfig, InvariantStatus } from "../engine/types";
import { card, colors, spacing, tabular, typography } from "../theme/tokens";
import { DotMatrix } from "./AnnouncementStrip";
import { Art3D } from "./Art3D";
import { formatAmount, formatEquation, StatusPill } from "./InvariantCard";
import { FadeIn, PulseOnChange } from "./Motion";

const ICON_PROPS = { stroke: colors.inkSecondary, strokeWidth: 1.6, fill: "none", strokeLinecap: "round" } as const;

function LinkIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1" {...ICON_PROPS} />
      <Path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1" {...ICON_PROPS} />
    </Svg>
  );
}

function TargetIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={9} {...ICON_PROPS} />
      <Circle cx={12} cy={12} r={4} {...ICON_PROPS} />
    </Svg>
  );
}

function ScaleIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path d="M12 4v16M7 20h10M5 7h14M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z" {...ICON_PROPS} />
    </Svg>
  );
}

function FeatureCard({
  icon,
  art,
  title,
  wide,
  order,
  children,
}: {
  readonly icon: ReactNode;
  readonly art: ReactNode;
  readonly title: string;
  readonly wide: boolean;
  readonly order: number;
  readonly children: ReactNode;
}) {
  return (
    <FadeIn delay={order * 90} {...(wide ? { style: styles.cardWide } : {})}>
      <View style={[styles.card, wide && styles.cardFill]}>
        <View style={styles.accent} pointerEvents="none">
          <DotMatrix rows={4} columns={9} opacity={0.22} />
        </View>
        <View style={styles.art} pointerEvents="none">
          {art}
        </View>
        {icon}
        <Text style={styles.title}>{title}</Text>
        {children}
      </View>
    </FadeIn>
  );
}

function ChainMetric({ chain, ledgerLabel }: { readonly chain: ChainConfig; readonly ledgerLabel: string }) {
  const trapped = chain.state === "qT";
  return (
    <>
      <Text style={styles.line}>
        State <Text style={[styles.metric, trapped && { color: colors.trapText }]}>{chain.state}</Text>
        {trapped ? <Text style={{ color: colors.trapText }}> TRAP</Text> : null}
        <Text style={styles.suffix}>
          {" "}
          · {ledgerLabel} {formatAmount(chain.ledgerValue)}
        </Text>
      </Text>
      <Text style={styles.stack}>Stack [{chain.stack.join(", ")}]</Text>
    </>
  );
}

interface TelemetryGridProps {
  readonly a1: ChainConfig;
  readonly a2: ChainConfig;
  readonly invariant: InvariantStatus;
  readonly wide: boolean;
}

export function TelemetryGrid({ a1, a2, invariant, wide }: TelemetryGridProps) {
  return (
    <View style={[styles.grid, wide && styles.gridWide]}>
      <FeatureCard
        icon={<LinkIcon />}
        title="Source Chain (A₁)"
        art={<Art3D kind="cube" size={68} primary={a1.state === "qT" ? colors.trap : colors.chainA1} />}
        wide={wide}
        order={0}
      >
        <ChainMetric chain={a1} ledgerLabel="Locked" />
      </FeatureCard>
      <FeatureCard
        icon={<TargetIcon />}
        title="Destination Chain (A₂)"
        art={<Art3D kind="cube" size={68} phase={1.7} primary={a2.state === "qT" ? colors.trap : colors.chainA2} />}
        wide={wide}
        order={1}
      >
        <ChainMetric chain={a2} ledgerLabel="Minted" />
      </FeatureCard>
      <FeatureCard
        icon={<ScaleIcon />}
        title="Value Invariant (Inv)"
        art={<Art3D kind="gem" size={72} phase={3.1} primary={invariant.holds ? colors.safe : colors.trap} />}
        wide={wide}
        order={2}
      >
        <Text style={styles.line}>
          L = M + ΣC₁₂{" "}
          <Text style={[styles.metric, !invariant.holds && { color: colors.trapText }]}>
            {formatEquation(invariant)}
          </Text>
        </Text>
        <View style={styles.pillRow}>
          <PulseOnChange signature={formatEquation(invariant)}>
            <StatusPill holds={invariant.holds} />
          </PulseOnChange>
        </View>
      </FeatureCard>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 14 },
  gridWide: { flexDirection: "row" },
  card: { ...card, borderRadius: 14, padding: 18, overflow: "hidden" },
  cardWide: { flex: 1 },
  cardFill: { flexGrow: 1 },
  art: { position: "absolute", top: 6, right: 10 },
  accent: { position: "absolute", top: 14, right: 14 },
  title: { fontSize: 13, fontWeight: "600", color: colors.inkBody, marginTop: spacing.xxl - spacing.xs },
  line: { fontSize: 12, color: colors.inkSecondary, marginTop: 6, ...tabular },
  metric: { fontSize: 18, fontWeight: "700", color: colors.inkPrimary, ...tabular },
  suffix: { fontStyle: "italic" },
  stack: { ...typography.codeTabular, color: colors.inkSecondary, marginTop: spacing.xs },
  pillRow: { flexDirection: "row", marginTop: spacing.xs },
});
