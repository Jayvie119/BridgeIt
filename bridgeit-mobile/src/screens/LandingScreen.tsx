import { useState, type ReactNode } from "react";
import { Animated, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { DotMatrix } from "../components/AnnouncementStrip";
import { Art3D, type ArtKind } from "../components/Art3D";
import { BridgeDemo } from "../components/BridgeDemo";
import { DriftingGlow, FadeIn, PressableLift, Tilt, useCountUp, useLoop } from "../components/Motion";
import { SCENARIOS, type ScenarioId } from "../engine/scenarios";
import { MAX_BOUND } from "../engine/verifier";
import { card, colors, gradients, layout, radii, spacing, typography } from "../theme/tokens";

const STATS: readonly { value: number; prefix: string; label: string }[] = [
  { value: 2, prefix: "", label: "chains modeled as pushdown automata" },
  { value: 8, prefix: "", label: "deterministic transition rules, δ1–δ8" },
  { value: SCENARIOS.length, prefix: "", label: "canonical attack and safe scenarios" },
  { value: MAX_BOUND, prefix: "≤ ", label: "context switches explored (bound k)" },
];

const FEATURES: readonly {
  title: string;
  formula: string;
  body: string;
  art: { kind: ArtKind; primary: string; secondary: string };
}[] = [
  {
    title: "Reentrancy Safety",
    art: { kind: "stack", primary: colors.brandBlueMid, secondary: colors.warn },
    formula: "δ8: (qC, ε, S) → qT",
    body: "Each chain keeps its own call stack. Finalizing while a caller frame is still suspended traps, while ordinary call-and-return nesting stays safe.",
  },
  {
    title: "Value Conservation",
    art: { kind: "coins", primary: colors.chainA2, secondary: colors.chainA1 },
    formula: "L = M + ΣC₁₂",
    body: "Locked value must equal minted value plus messages in transit, checked after every step. A replayed or out-of-order mint breaks it.",
  },
  {
    title: "Bounded Reachability",
    art: { kind: "ring", primary: colors.chainA1, secondary: colors.chainA1 },
    formula: "switches ≤ k",
    body: "Unrestricted reachability for communicating pushdown systems is undecidable, so exploration stops at k context switches and says so.",
  },
];

const PIPELINE: readonly { title: string; body: string }[] = [
  { title: "Parse", body: "Each trace line becomes a typed event. Errors report the exact line number." },
  { title: "Simulate", body: "A₁ and A₂ run as deterministic PDAs with automatic ε-moves." },
  { title: "Account", body: "FIFO channels and ledgers update, then the invariant is checked." },
  { title: "Verdict", body: "Safe under bound k, or a violation with its counterexample trace." },
];

const AUTHORS = "De Osio, Ella P. · Enorme, Jayvie Lorenz G. · Tisoy, Stiffany F. · Tugalon, Sean Christian Mhel P.";

/** Reports whether a block has scrolled into view; once true it stays true. */
function Section({
  revealLine,
  children,
}: {
  readonly revealLine: number;
  readonly children: (visible: boolean) => ReactNode;
}) {
  const [top, setTop] = useState<number | null>(null);
  const visible = top !== null && top < revealLine;
  return <View onLayout={(event) => setTop(event.nativeEvent.layout.y)}>{children(visible)}</View>;
}

function SectionTitle({
  title,
  caption,
  visible,
}: {
  readonly title: string;
  readonly caption: string;
  readonly visible: boolean;
}) {
  return (
    <FadeIn visible={visible} style={styles.sectionTitle}>
      <Text style={styles.heading} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.caption}>{caption}</Text>
    </FadeIn>
  );
}

function Stat({ stat, visible }: { readonly stat: (typeof STATS)[number]; readonly visible: boolean }) {
  const current = useCountUp(stat.value, visible);
  return (
    <>
      <Text style={styles.statValue} accessibilityLabel={`${stat.prefix}${stat.value}`}>
        {stat.prefix}
        {current}
      </Text>
      <Text style={styles.caption}>{stat.label}</Text>
    </>
  );
}

function PulsingDots() {
  const progress = useLoop(2600, { yoyo: true, rest: 0.5 });
  const opacity = progress.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.4] });
  return (
    <Animated.View style={[styles.heroDots, { opacity }]} pointerEvents="none">
      <DotMatrix rows={8} columns={18} pitch={9} />
    </Animated.View>
  );
}

function Monogram() {
  return (
    <Svg width={28} height={28} viewBox="0 0 28 28">
      <Circle cx={10} cy={14} r={7} stroke={colors.ctaPrimaryBg} strokeWidth={2.4} fill="none" />
      <Circle cx={18} cy={14} r={7} stroke={colors.ctaPrimaryBg} strokeWidth={2.4} fill="none" />
    </Svg>
  );
}

function PrimaryButton({ label, onPress }: { readonly label: string; readonly onPress: () => void }) {
  return (
    <PressableLift accessibilityRole="button" onPress={onPress} style={styles.primary}>
      <Text style={styles.primaryText}>{label}</Text>
    </PressableLift>
  );
}

interface LandingScreenProps {
  readonly wide: boolean;
  readonly onLaunch: () => void;
  readonly onOpenModel: () => void;
  readonly onOpenScenario: (id: ScenarioId) => void;
}

export function LandingScreen({ wide, onLaunch, onOpenModel, onOpenScenario }: LandingScreenProps) {
  const [viewport, setViewport] = useState(0);
  const [furthest, setFurthest] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const revealLine = furthest + viewport * 0.92;
  const [start, middle, end] = gradients.safe;
  const columns = (wideBasis: `${number}%`, narrowBasis: `${number}%`) => ({
    flexBasis: wide ? wideBasis : narrowBasis,
  });

  return (
    <View style={styles.root}>
      <View style={[styles.nav, scrolled && styles.navScrolled]}>
        <View style={[styles.navInner, styles.column]}>
          <Monogram />
          <Text style={styles.brand}>BridgeIt</Text>
          <PressableLift accessibilityRole="button" onPress={onLaunch} style={[styles.primary, styles.navCta]}>
            <Text style={styles.primaryText}>Launch App</Text>
          </PressableLift>
        </View>
      </View>

      <ScrollView
        onLayout={(event) => setViewport(event.nativeEvent.layout.height)}
        scrollEventThrottle={32}
        onScroll={(event) => {
          const y = event.nativeEvent.contentOffset.y;
          setScrolled(y > 8);
          // Coarse updates only, to avoid re-rendering on every scroll frame.
          setFurthest((previous) => (y > previous + 32 ? y : previous));
        }}
        contentContainerStyle={[styles.column, styles.content]}
      >
        <View style={styles.hero}>
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="landingHero" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={start} />
                  <Stop offset="0.55" stopColor={middle} />
                  <Stop offset="1" stopColor={end} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#landingHero)" />
            </Svg>
          </View>
          <DriftingGlow
            id="glowBlue"
            color={colors.brandBlueLight}
            size={520}
            duration={9000}
            travel={60}
            style={styles.glowOne}
          />
          <DriftingGlow
            id="glowViolet"
            color={colors.chainA1}
            size={420}
            duration={12000}
            travel={80}
            style={styles.glowTwo}
          />
          <PulsingDots />

          <View style={[styles.heroRow, wide && styles.heroRowWide]}>
            <View style={[styles.heroCopy, wide && styles.heroColumn]}>
              <FadeIn style={styles.eyebrow}>
                <Text style={styles.eyebrowText}>OFFLINE CPDA VERIFIER · ZERO GAS</Text>
              </FadeIn>
              <FadeIn delay={90} offset={22} duration={600}>
                <Text style={[styles.title, wide && styles.titleWide]} accessibilityRole="header">
                  Verify the bridge before it moves value.
                </Text>
              </FadeIn>
              <FadeIn delay={200} offset={18} duration={600}>
                <Text style={styles.lede}>
                  BridgeIt models a two-chain lock-and-mint bridge as communicating pushdown automata, then checks your
                  scenario trace for reentrancy and unbacked mints.
                </Text>
              </FadeIn>
              <FadeIn delay={320} style={styles.actions}>
                <PrimaryButton label="Launch Verifier" onPress={onLaunch} />
                <PressableLift accessibilityRole="button" onPress={onOpenModel} style={styles.secondary}>
                  <Text style={styles.secondaryText}>Explore the Model</Text>
                </PressableLift>
              </FadeIn>
            </View>
            <FadeIn delay={260} offset={32} duration={700} style={wide ? styles.heroColumn : styles.heroDemo}>
              <BridgeDemo />
            </FadeIn>
          </View>
        </View>

        <Section revealLine={revealLine}>
          {(visible) => (
            <View style={styles.grid}>
              {STATS.map((stat, index) => (
                <FadeIn
                  key={stat.label}
                  visible={visible}
                  delay={index * 80}
                  style={[styles.stat, columns("22%", "45%")]}
                >
                  <Stat stat={stat} visible={visible} />
                </FadeIn>
              ))}
            </View>
          )}
        </Section>

        <Section revealLine={revealLine}>
          {(visible) => (
            <View style={styles.block}>
              <SectionTitle
                visible={visible}
                title="What it checks"
                caption="Two classes of execution-level bridge defects, within a stated bound."
              />
              <View style={styles.grid}>
                {FEATURES.map((feature, index) => (
                  <FadeIn
                    key={feature.title}
                    visible={visible}
                    delay={120 + index * 110}
                    offset={26}
                    style={[styles.cell, columns("30%", "100%")]}
                  >
                    <Tilt degrees={7} style={styles.grow}>
                      <View style={styles.featureCard}>
                        <View style={styles.cornerDots} pointerEvents="none">
                          <DotMatrix rows={4} columns={9} opacity={0.22} />
                        </View>
                        <View style={styles.featureArt}>
                          <Art3D {...feature.art} size={132} phase={index * 1.4} />
                        </View>
                        <Text style={styles.cardTitle}>{feature.title}</Text>
                        <Text style={styles.formula}>{feature.formula}</Text>
                        <Text style={styles.caption}>{feature.body}</Text>
                      </View>
                    </Tilt>
                  </FadeIn>
                ))}
              </View>
            </View>
          )}
        </Section>

        <Section revealLine={revealLine}>
          {(visible) => (
            <View style={styles.block}>
              <SectionTitle
                visible={visible}
                title="How it works"
                caption="A four-stage offline pipeline that runs on your device."
              />
              <View style={styles.grid}>
                {PIPELINE.map((stage, index) => (
                  <FadeIn
                    key={stage.title}
                    visible={visible}
                    delay={120 + index * 140}
                    style={[styles.cell, columns("22%", "100%")]}
                  >
                    <View style={styles.stage}>
                      <Text style={styles.stageNumber}>{index + 1}</Text>
                      <Text style={styles.cardTitle}>{stage.title}</Text>
                      <Text style={styles.caption}>{stage.body}</Text>
                    </View>
                  </FadeIn>
                ))}
              </View>
            </View>
          )}
        </Section>

        <Section revealLine={revealLine}>
          {(visible) => (
            <View style={styles.block}>
              <SectionTitle
                visible={visible}
                title="Try a scenario"
                caption="Opens the verifier with the trace loaded."
              />
              <View style={styles.grid}>
                {SCENARIOS.map((scenario, index) => {
                  const safe = scenario.expected === "SAFE";
                  return (
                    <FadeIn
                      key={scenario.id}
                      visible={visible}
                      delay={100 + index * 90}
                      style={[styles.cell, columns("22%", "45%")]}
                    >
                      <PressableLift
                        accessibilityRole="button"
                        onPress={() => onOpenScenario(scenario.id)}
                        lift={6}
                        style={styles.scenario}
                        hoverStyle={styles.scenarioHover}
                      >
                        <Text style={styles.cardTitle}>{scenario.name}</Text>
                        <Text style={[styles.caption, styles.grow]}>{scenario.summary}</Text>
                        <Text style={[styles.outcome, { color: safe ? colors.safeText : colors.trapText }]}>
                          ● {scenario.expected} ↗
                        </Text>
                      </PressableLift>
                    </FadeIn>
                  );
                })}
              </View>
            </View>
          )}
        </Section>

        <Section revealLine={revealLine}>
          {(visible) => (
            <FadeIn visible={visible} style={styles.closing}>
              <Text style={styles.heading}>Know what “safe” means here</Text>
              <Text style={styles.closingText}>
                A safe verdict covers only the trace you supply, up to k context switches. Consensus attacks, validator
                key compromise, signature forgery and relayer bugs are out of scope. BridgeIt never connects to a live
                blockchain.
              </Text>
              <PrimaryButton label="Launch Verifier" onPress={onLaunch} />
            </FadeIn>
          )}
        </Section>

        <View style={styles.footer}>
          <Text style={styles.footerText}>COSC 302 · Automata and Language Theory · PUP-CCIS · BSCS 3-5</Text>
          <Text style={styles.footerText}>{AUTHORS}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgCanvas },
  column: { width: "100%", maxWidth: layout.contentMaxWidth, alignSelf: "center" },
  nav: { borderBottomWidth: 1, borderBottomColor: "transparent" },
  navScrolled: { borderBottomColor: colors.borderSubtle, backgroundColor: colors.bgSidebar },
  navInner: {
    height: layout.utilityBarHeight + spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  brand: { fontSize: 16, fontWeight: "700", color: colors.inkPrimary },
  navCta: { marginLeft: "auto" },
  content: { padding: spacing.lg, gap: 56 },
  hero: {
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderAccent,
    overflow: "hidden",
  },
  glowOne: { top: -220, right: -80 },
  glowTwo: { bottom: -240, left: -100 },
  heroDots: { position: "absolute", top: spacing.lg, right: spacing.lg },
  heroRow: { padding: spacing.xl, gap: spacing.xxl },
  heroRowWide: { flexDirection: "row", alignItems: "center", padding: 40 },
  heroColumn: { flex: 1 },
  heroCopy: { gap: spacing.lg },
  heroDemo: { width: "100%" },
  eyebrow: {
    alignSelf: "flex-start",
    backgroundColor: colors.badgeOnGradient,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  eyebrowText: { ...typography.labelMicro, color: colors.inkPrimary },
  title: { fontSize: 32, lineHeight: 38, fontWeight: "700", letterSpacing: -0.8, color: colors.ctaPrimaryBg },
  titleWide: { fontSize: 46, lineHeight: 52, letterSpacing: -1.4 },
  lede: { fontSize: 15, lineHeight: 23, color: colors.inkSoft, maxWidth: 480 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  primary: {
    minHeight: layout.touchTarget,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 18,
    borderRadius: radii.md,
    backgroundColor: colors.ctaPrimaryBg,
  },
  primaryText: { fontSize: 13, fontWeight: "700", color: colors.ctaPrimaryText },
  secondary: {
    minHeight: layout.touchTarget,
    justifyContent: "center",
    paddingHorizontal: 18,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.ctaSecondaryBorder,
    backgroundColor: colors.ctaSecondaryBg,
  },
  secondaryText: { fontSize: 13, fontWeight: "600", color: colors.ctaSecondaryText },
  block: { gap: spacing.lg },
  sectionTitle: { gap: spacing.xs },
  heading: { fontSize: 22, lineHeight: 28, fontWeight: "700", letterSpacing: -0.3, color: colors.inkPrimary },
  caption: { ...typography.bodyDefault, color: colors.inkSecondary },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  cell: { flexGrow: 1 },
  grow: { flexGrow: 1 },
  stat: { flexGrow: 1, borderLeftWidth: 1, borderLeftColor: colors.borderStrong, paddingLeft: spacing.md },
  statValue: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: "700",
    color: colors.inkPrimary,
    fontVariant: ["tabular-nums"],
  },
  featureCard: { ...card, flexGrow: 1, padding: spacing.xl, gap: spacing.sm, overflow: "hidden" },
  featureArt: { alignSelf: "center" },
  cornerDots: { position: "absolute", top: 14, right: 14 },
  cardTitle: { ...typography.cardTitle, color: colors.inkPrimary },
  formula: { ...typography.codeTrace, color: colors.brandBlueLight },
  stage: {
    flexGrow: 1,
    borderTopWidth: 1,
    borderTopColor: colors.borderStrong,
    paddingTop: spacing.md,
    gap: spacing.xs,
  },
  stageNumber: { ...typography.codeTabular, color: colors.brandBlueLight },
  scenario: { ...card, flexGrow: 1, borderRadius: radii.lg, padding: spacing.md, gap: 6 },
  scenarioHover: { backgroundColor: colors.bgSurfaceElevated, borderColor: colors.brandBlueMid },
  outcome: typography.labelMicro,
  closing: { ...card, alignItems: "center", gap: spacing.md, paddingVertical: 40 },
  closingText: { ...typography.bodyDefault, color: colors.inkSecondary, textAlign: "center", maxWidth: 620 },
  footer: { borderTopWidth: 1, borderTopColor: colors.borderSubtle, paddingVertical: spacing.xl, gap: spacing.xs },
  footerText: { fontSize: 12, lineHeight: 18, color: colors.inkSecondary, textAlign: "center" },
});
