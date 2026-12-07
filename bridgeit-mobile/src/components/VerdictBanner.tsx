import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import type { VerificationResult } from "../engine/types";
import { colors, gradients, heroBorders, layout, radii, spacing, typography } from "../theme/tokens";
import { Art3D, type ArtKind } from "./Art3D";
import { formatEquation } from "./InvariantCard";
import { DriftingGlow, FadeIn, PressableLift, Tilt } from "./Motion";

interface Copy {
  readonly tone: "safe" | "violation" | "parseError";
  readonly eyebrow: string;
  readonly headline: string;
  readonly subtitle: string;
  readonly cta: string;
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function describe(result: VerificationResult): Copy {
  if (result.verdict === "PARSE_ERROR") {
    const first = result.parseErrors[0];
    return {
      tone: "parseError",
      eyebrow: `PARSE ERROR · ${plural(result.parseErrors.length, "line")}`,
      headline: "Trace Could Not Be Parsed",
      subtitle: first ? `Line ${first.lineNumber}: ${first.message}` : "Check the trace syntax.",
      cta: "Fix in Trace Editor",
    };
  }

  const step = result.violatingStep;
  if (step) {
    const where = `Step ${step.stepIndex} (line ${step.event.lineNumber}: ${step.event.source})`;
    const detail = {
      REENTRANCY: {
        headline: "Reentrancy Trap Triggered (δ8)",
        subtitle: `${where} finalized while a suspended caller frame remained on the stack.`,
      },
      INVALID_TRANSITION: {
        headline: "Invalid Transition Trap",
        subtitle: `${where} has no rule in δ1–δ8 for the current state and stack top.`,
      },
      VALUE_CONSERVATION: {
        headline: "Value Conservation Violated",
        subtitle: `${where} broke the invariant: ${formatEquation(step.invariant)}.`,
      },
    }[result.violationKind ?? "VALUE_CONSERVATION"];
    return {
      tone: "violation",
      eyebrow: `VIOLATION AT STEP ${step.stepIndex}`,
      ...detail,
      cta: "Inspect Counterexample",
    };
  }

  const last = result.steps[result.steps.length - 1];
  const conserved = last ? ` Value conserved: ${formatEquation(last.invariant)}.` : "";
  const eyebrow = `SAFE UNDER BOUND ${result.boundK}`;
  const cta = "Inspect Step-by-Step Trace";

  if (result.boundReached) {
    return {
      tone: "safe",
      eyebrow,
      headline: "No Violation Within Bound",
      subtitle: `Bound k = ${result.boundK} reached: ${plural(result.uncheckedEvents, "event")} not checked. Raise k to explore further.`,
      cta,
    };
  }
  return {
    tone: "safe",
    eyebrow,
    headline: result.allFinalized ? "Transfer Verified Safe" : "No Violation Found",
    subtitle: result.allFinalized
      ? `Both chains finalized in qF.${conserved}`
      : `All events checked, but not every chain has finalized.${conserved}`,
    cta,
  };
}

/** Linked rings for A1 ↔ A2; they come apart when the bridge is violated. */
const ART: Record<Copy["tone"], { kind: ArtKind; primary: string; secondary: string }> = {
  safe: { kind: "rings", primary: colors.chainA1, secondary: colors.chainA2 },
  violation: { kind: "brokenRings", primary: colors.trap, secondary: colors.trapText },
  parseError: { kind: "brokenRings", primary: colors.warn, secondary: colors.warnText },
};
/** Card width from which the artwork sits beside the copy. */
const SIDE_ART_WIDTH = 620;
const SIDE_ART_SIZE = 180;

interface VerdictBannerProps {
  readonly result: VerificationResult;
  readonly onPrimary: () => void;
}

export function VerdictBanner({ result, onPrimary }: VerdictBannerProps) {
  const copy = describe(result);
  const [start, middle, end] = gradients[copy.tone];
  const [width, setWidth] = useState(0);
  const side = width >= SIDE_ART_WIDTH;
  const art = <Art3D {...ART[copy.tone]} size={side ? SIDE_ART_SIZE : 92} />;

  return (
    <Tilt degrees={3}>
      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={[styles.card, { borderColor: heroBorders[copy.tone], backgroundColor: start }]}
      >
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="heroLinear" x1="0" y1="0" x2="1" y2="0.6">
                <Stop offset="0" stopColor={start} />
                <Stop offset="0.52" stopColor={middle} />
                <Stop offset="1" stopColor={end} />
              </LinearGradient>
              <RadialGradient id="heroGlow" cx="0" cy="0" r="0.6">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.07" />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#heroLinear)" />
            <Rect width="100%" height="100%" fill="url(#heroGlow)" />
          </Svg>
        </View>

        <DriftingGlow id="verdictGlow" color={end} size={420} duration={8000} travel={50} style={styles.drift} />

        {width > 0 ? (
          <View style={side ? styles.artSide : styles.artTop} pointerEvents="none">
            {art}
          </View>
        ) : null}

        {/* Re-keyed only when the verdict changes, not on every keystroke. */}
        <FadeIn
          key={`${copy.eyebrow}-${copy.headline}`}
          offset={10}
          style={[styles.body, side && styles.bodyBesideArt]}
        >
          <View style={styles.eyebrow}>
            <Text style={styles.eyebrowText}>{copy.eyebrow}</Text>
          </View>
          <Text style={styles.headline} accessibilityRole="header">
            {copy.headline}
          </Text>
          <Text style={styles.subtitle} numberOfLines={3}>
            {copy.subtitle}
          </Text>
          <PressableLift accessibilityRole="button" onPress={onPrimary} style={styles.cta}>
            <Svg width={16} height={16} viewBox="0 0 16 16">
              <Path d="M4 2.5 13 8 4 13.5z" fill={colors.ctaPrimaryText} />
            </Svg>
            <Text style={styles.ctaText}>{copy.cta}</Text>
          </PressableLift>
        </FadeIn>
      </View>
    </Tilt>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: "hidden",
    paddingVertical: 24,
    paddingHorizontal: spacing.xxl,
  },
  body: { gap: spacing.sm, alignItems: "flex-start" },
  drift: { top: -210, right: -90 },
  artSide: { position: "absolute", right: spacing.xxl, top: 0, bottom: 0, justifyContent: "center" },
  artTop: { alignSelf: "flex-end", marginTop: -spacing.md, marginBottom: -spacing.sm },
  bodyBesideArt: { paddingRight: SIDE_ART_SIZE },
  eyebrow: {
    backgroundColor: colors.badgeOnGradient,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  eyebrowText: { ...typography.labelMicro, color: colors.inkPrimary, fontVariant: ["tabular-nums"] },
  headline: { ...typography.displayHero, color: colors.ctaPrimaryBg },
  subtitle: { ...typography.bodyDefault, color: colors.inkSoft, maxWidth: 620, fontVariant: ["tabular-nums"] },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.sm,
    minHeight: layout.touchTarget,
    paddingHorizontal: 18,
    borderRadius: radii.md,
    backgroundColor: colors.ctaPrimaryBg,
  },
  ctaText: { fontSize: 13, fontWeight: "700", color: colors.ctaPrimaryText },
});
