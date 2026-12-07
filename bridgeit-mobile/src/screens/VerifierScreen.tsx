import { useRef, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextStyle } from "react-native";
import { AnnouncementStrip } from "../components/AnnouncementStrip";
import { PressableLift } from "../components/Motion";
import { TelemetryGrid } from "../components/TelemetryGrid";
import { VerdictBanner } from "../components/VerdictBanner";
import { checkInvariant } from "../engine/cpda";
import { SCENARIOS, type ScenarioId } from "../engine/scenarios";
import type { ParseError, VerificationResult } from "../engine/types";
import { MAX_BOUND, MIN_BOUND } from "../engine/verifier";
import { card, colors, layout, radii, spacing, typography } from "../theme/tokens";

const LINE_HEIGHT = typography.codeTrace.lineHeight;
/** Deliberately generous so monospace lines never wrap and drift from the gutter. */
const CHAR_WIDTH = 8.4;
const QUICK_EVENTS = ["A1 call", "A1 send(5)", "A2 call", "A2 recv(5)", "A1 fin", "A2 fin"] as const;

export function BoundStepper({
  boundK,
  onChange,
  compact = false,
}: {
  readonly boundK: number;
  readonly onChange: (next: number) => void;
  readonly compact?: boolean;
}) {
  const button = (label: string, name: string, next: number, disabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => onChange(next)}
      style={styles.stepperButton}
    >
      <Text style={[styles.stepperSign, disabled && { color: colors.inkGutter }]}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={styles.stepper}>
      {button("−", "Decrease bound k", boundK - 1, boundK <= MIN_BOUND)}
      <Text style={styles.stepperValue}>{compact ? `k=${boundK}` : `Bound k = ${boundK}`}</Text>
      {button("+", "Increase bound k", boundK + 1, boundK >= MAX_BOUND)}
    </View>
  );
}

function TintedLine({ line }: { readonly line: string }) {
  const commentAt = line.search(/#|\/\//);
  const code = commentAt === -1 ? line : line.slice(0, commentAt);
  const comment = commentAt === -1 ? "" : line.slice(commentAt);
  return (
    <>
      {code.split(/(\s+)/).map((token, index) => {
        const upper = token.toUpperCase();
        const color = upper === "A1" ? colors.chainA1Text : upper === "A2" ? colors.chainA2 : colors.inkPrimary;
        return (
          <Text key={index} style={{ color }}>
            {token}
          </Text>
        );
      })}
      <Text style={{ color: colors.inkMuted }}>{comment}</Text>
    </>
  );
}

/** A transparent TextInput laid exactly over a tinted copy of its text. */
function TraceEditor({
  value,
  errors,
  onChange,
  inputRef,
}: {
  readonly value: string;
  readonly errors: readonly ParseError[];
  readonly onChange: (next: string) => void;
  readonly inputRef: React.RefObject<TextInput>;
}) {
  const [viewport, setViewport] = useState(0);
  const lines = value.split("\n");
  const errorLines = new Set(errors.map((error) => error.lineNumber));
  const longest = lines.reduce((max, line) => Math.max(max, line.length), 0);
  const width = Math.max(viewport, (longest + 2) * CHAR_WIDTH + spacing.lg);
  const height = Math.max(lines.length, 8) * LINE_HEIGHT + spacing.md * 2;

  return (
    <View style={[styles.editor, errors.length > 0 && { borderColor: colors.trap }]}>
      <View style={styles.gutter}>
        {lines.map((_, index) => {
          const bad = errorLines.has(index + 1);
          return (
            <View key={index} style={styles.gutterRow}>
              <View style={[styles.errorDot, bad && { backgroundColor: colors.trap }]} />
              <Text style={[styles.lineNumber, bad && { color: colors.trapText }]}>{index + 1}</Text>
            </View>
          );
        })}
      </View>
      <View style={styles.editorBody} onLayout={(event) => setViewport(event.nativeEvent.layout.width)}>
        <ScrollView horizontal keyboardShouldPersistTaps="handled">
          <View style={{ width, height }}>
            <Text style={[styles.code, styles.codeLayer]} aria-hidden>
              {lines.map((line, index) => (
                <Text key={index}>
                  <TintedLine line={line} />
                  {index < lines.length - 1 ? "\n" : ""}
                </Text>
              ))}
            </Text>
            <TextInput
              ref={inputRef}
              accessibilityLabel="Trace DSL editor"
              value={value}
              onChangeText={onChange}
              multiline
              scrollEnabled={false}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              cursorColor={colors.inkPrimary}
              selectionColor="rgba(96, 165, 250, 0.35)"
              style={[styles.code, styles.input, webInput]}
            />
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

interface VerifierScreenProps {
  readonly wide: boolean;
  readonly result: VerificationResult;
  readonly selectedScenarioId: ScenarioId;
  readonly scenarioName: string;
  readonly traceText: string;
  readonly boundK: number;
  readonly onSelectScenario: (id: ScenarioId) => void;
  readonly onChangeTrace: (next: string) => void;
  readonly onChangeBound: (next: number) => void;
  readonly onReset: () => void;
  readonly onOpenInspector: () => void;
  readonly onInspectOutcome: () => void;
}

export function VerifierScreen(props: VerifierScreenProps) {
  const { wide, result, traceText, boundK } = props;
  const inputRef = useRef<TextInput>(null);
  const { a1, a2 } = result.finalConfig;

  const append = (event: string) => {
    const base = traceText.replace(/\s+$/, "");
    props.onChangeTrace(base === "" ? event : `${base}\n${event}`);
  };

  return (
    <>
      <AnnouncementStrip
        scenarioName={props.scenarioName}
        onReset={props.onReset}
        onOpenInspector={props.onOpenInspector}
      />
      <VerdictBanner
        result={result}
        onPrimary={result.verdict === "PARSE_ERROR" ? () => inputRef.current?.focus() : props.onInspectOutcome}
      />

      <View style={styles.sectionHeader}>
        <Text style={styles.heading}>Live CPDA Telemetry</Text>
        <Text style={styles.meta}>
          {result.verdict === "PARSE_ERROR"
            ? "Initial configuration (trace not run)"
            : `After step ${result.steps.length} of ${result.totalEvents} · Switches ${result.contextSwitchesUsed} / ${result.boundK}`}
        </Text>
      </View>
      <TelemetryGrid a1={a1} a2={a2} invariant={checkInvariant(result.finalConfig)} wide={wide} />

      <Text style={styles.heading}>Canonical Scenarios</Text>
      <View style={styles.scenarios}>
        {SCENARIOS.map((scenario) => {
          const selected = scenario.id === props.selectedScenarioId;
          const safe = scenario.expected === "SAFE";
          return (
            <PressableLift
              hoverStyle={styles.scenarioHover}
              key={scenario.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => props.onSelectScenario(scenario.id)}
              style={[styles.scenario, { flexBasis: wide ? "22%" : "45%" }, selected && styles.scenarioSelected]}
            >
              <Text style={styles.scenarioName}>{scenario.name}</Text>
              <Text style={styles.scenarioSummary}>{scenario.summary}</Text>
              <View style={styles.outcome}>
                <View style={[styles.outcomeDot, { backgroundColor: safe ? colors.safe : colors.trap }]} />
                <Text style={[styles.outcomeText, { color: safe ? colors.safeText : colors.trapText }]}>
                  {scenario.expected}
                </Text>
                <Text style={styles.meta}>k = {scenario.boundK}</Text>
              </View>
            </PressableLift>
          );
        })}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.heading}>Trace DSL</Text>
        <BoundStepper boundK={boundK} onChange={props.onChangeBound} />
      </View>
      <TraceEditor value={traceText} errors={result.parseErrors} onChange={props.onChangeTrace} inputRef={inputRef} />
      {result.parseErrors.length > 0 ? (
        <View style={styles.errors} accessibilityLiveRegion="polite">
          {result.parseErrors.map((error) => (
            <Text key={error.lineNumber} style={styles.errorText}>
              Line {error.lineNumber}: {error.message}
            </Text>
          ))}
        </View>
      ) : null}
      <ScrollView horizontal contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
        {QUICK_EVENTS.map((event) => (
          <PressableLift key={event} accessibilityRole="button" onPress={() => append(event)} style={styles.chip}>
            <Text style={styles.chipText}>+ {event}</Text>
          </PressableLift>
        ))}
      </ScrollView>
    </>
  );
}

/** react-native-web only: keep the caret visible over transparent text. */
const webInput = Platform.OS === "web" ? ({ caretColor: colors.inkPrimary, outlineStyle: "none" } as TextStyle) : null;

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  heading: { ...typography.headingSection, color: colors.inkPrimary },
  meta: { fontSize: 12, color: colors.inkSecondary, fontVariant: ["tabular-nums"] },
  scenarios: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  scenario: { ...card, borderRadius: radii.lg, padding: spacing.md, flexGrow: 1, gap: 6 },
  scenarioHover: { borderColor: colors.borderStrong },
  scenarioSelected: { backgroundColor: colors.bgSurfaceElevated, borderColor: colors.brandBlueMid },
  scenarioName: { ...typography.cardTitle, color: colors.inkPrimary },
  scenarioSummary: { ...typography.bodyDefault, color: colors.inkSecondary, flexGrow: 1 },
  outcome: { flexDirection: "row", alignItems: "center", gap: 6 },
  outcomeDot: { width: 8, height: 8, borderRadius: radii.pill },
  outcomeText: { ...typography.labelMicro, marginRight: "auto" },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    backgroundColor: colors.bgSurface,
  },
  stepperButton: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperSign: { fontSize: 18, fontWeight: "600", color: colors.inkPrimary },
  stepperValue: { ...typography.codeTabular, color: colors.inkPrimary, textAlign: "center", minWidth: 36 },
  editor: {
    flexDirection: "row",
    backgroundColor: colors.bgSubtle,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.lg,
    overflow: "hidden",
  },
  gutter: { paddingVertical: spacing.md, paddingLeft: spacing.sm, paddingRight: spacing.sm },
  gutterRow: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", height: LINE_HEIGHT, gap: 4 },
  errorDot: { width: 6, height: 6, borderRadius: radii.pill },
  lineNumber: { ...typography.codeTrace, fontSize: 12, color: colors.inkGutter, minWidth: 18, textAlign: "right" },
  editorBody: { flex: 1 },
  code: {
    ...typography.codeTrace,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    includeFontPadding: false,
  },
  codeLayer: { position: "absolute", top: 0, left: 0, right: 0 },
  input: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    color: "transparent",
    textAlignVertical: "top",
    margin: 0,
  },
  errors: {
    backgroundColor: colors.trapBg,
    borderColor: colors.trapBorder,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  errorText: { ...typography.bodyDefault, color: colors.trapText },
  chips: { gap: spacing.sm, paddingTop: 3 },
  chip: {
    minHeight: layout.touchTarget,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    backgroundColor: colors.bgSurfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
  },
  chipText: { ...typography.codeTabular, color: colors.inkPrimary },
});
