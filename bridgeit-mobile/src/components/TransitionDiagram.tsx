import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Path, Text as SvgText } from "react-native-svg";
import type { PdaState, RuleId } from "../engine/types";
import { colors, layout, monoFont, radii, spacing, typography } from "../theme/tokens";

const WIDTH = 680;
const HEIGHT = 340;
const RADIUS = 22;
/** Smallest rendered width at which edge labels stay legible. */
const MIN_RENDER_WIDTH = 520;
const MAX_RENDER_WIDTH = 760;

const NODES: Record<PdaState, { x: number; y: number; description: string }> = {
  q0: { x: 80, y: 150, description: "q0 · idle: no call frame yet. Start state." },
  qR: { x: 260, y: 150, description: "qR · running: a call frame is active." },
  qC: { x: 440, y: 150, description: "qC · checking a finalize request (left again by ε-move in the same step)." },
  qF: { x: 610, y: 70, description: "qF · accepting safe final state." },
  qT: { x: 610, y: 260, description: "qT · TRAP: unsafe, reached by δ8 or any unlisted transition." },
};

const STATES: readonly PdaState[] = ["q0", "qR", "qC", "qF", "qT"];

interface Edge {
  readonly rules: readonly RuleId[];
  readonly path: string;
  /** Arrowhead tip and heading in degrees. */
  readonly tip: readonly [number, number, number];
  readonly label: string;
  readonly at: readonly [number, number];
  readonly dashed?: boolean;
}

const EDGES: readonly Edge[] = [
  { rules: ["δ1"], path: "M102 150 H236", tip: [238, 150, 0], label: "δ1 call, Z0/AZ0", at: [170, 141] },
  {
    rules: ["δ2"],
    path: "M244 135 C170 60 250 40 255 126",
    tip: [255, 128, 85],
    label: "δ2 call, A/AS",
    at: [170, 66],
  },
  {
    rules: ["δ5"],
    path: "M267 129 C285 40 360 70 279 138",
    tip: [278, 139, 140],
    label: "δ5 send|recv, A/A",
    at: [352, 58],
  },
  {
    rules: ["δ3", "δ4"],
    path: "M248 169 C205 250 315 250 273 170",
    tip: [272, 170, -118],
    label: "δ3 ret, A/ε · δ4 ε, S/A",
    at: [260, 247],
  },
  { rules: ["δ6"], path: "M282 150 H416", tip: [418, 150, 0], label: "δ6 fin, A/ε", at: [350, 141] },
  { rules: ["δ7"], path: "M458 138 L587 79", tip: [589, 78, -25], label: "δ7 ε, Z0/Z0", at: [494, 96] },
  { rules: ["δ8"], path: "M458 162 L587 248", tip: [589, 250, 34], label: "δ8 ε, S/S", at: [554, 197] },
  {
    rules: ["TRAP"],
    path: "M80 172 C100 330 420 325 586 270",
    tip: [588, 269, -18],
    label: "TRAP: any unlisted move (from any state)",
    at: [300, 322],
    dashed: true,
  },
];

function nodeStroke(state: PdaState): string {
  if (state === "qF") return colors.safe;
  if (state === "qT") return colors.trap;
  return colors.inkGutter;
}

function highlight(state: PdaState): string {
  if (state === "qF") return colors.safe;
  if (state === "qT") return colors.trap;
  return colors.brandBlue;
}

interface TransitionDiagramProps {
  readonly a1State: PdaState;
  readonly a2State: PdaState;
  readonly activeRules: readonly RuleId[];
}

export function TransitionDiagram({ a1State, a2State, activeRules }: TransitionDiagramProps) {
  const [selected, setSelected] = useState<PdaState | null>(null);
  const [available, setAvailable] = useState(0);
  const width = Math.min(Math.max(available, MIN_RENDER_WIDTH), MAX_RENDER_WIDTH);

  return (
    <View style={styles.container}>
      <View onLayout={(event) => setAvailable(event.nativeEvent.layout.width)}>
        <ScrollView horizontal contentContainerStyle={styles.canvas}>
          <Svg
            width={width}
            height={(width * HEIGHT) / WIDTH}
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            accessibilityLabel={`State diagram. A1 is in ${a1State}, A2 is in ${a2State}.`}
          >
            {/* Start marker */}
            <Path d="M24 150 H54" stroke={colors.inkSecondary} strokeWidth={1.5} />
            <Path d="M58 150 l-9 -5 v10z" fill={colors.inkSecondary} />

            {EDGES.map((edge) => {
              const active = edge.rules.some((rule) => activeRules.includes(rule));
              const stroke = active ? colors.brandBlueLight : colors.inkMuted;
              const [tipX, tipY, angle] = edge.tip;
              return (
                <G key={edge.label}>
                  <Path
                    d={edge.path}
                    stroke={stroke}
                    strokeWidth={active ? 2.5 : 1.2}
                    fill="none"
                    {...(edge.dashed ? { strokeDasharray: "5 5" } : {})}
                  />
                  <Path d="M0 0 l-9 -5 v10z" fill={stroke} transform={`translate(${tipX} ${tipY}) rotate(${angle})`} />
                  <SvgText
                    x={edge.at[0]}
                    y={edge.at[1]}
                    fill={active ? colors.inkPrimary : colors.inkSecondary}
                    fontSize={11}
                    fontWeight={active ? "700" : "500"}
                    fontFamily={monoFont}
                    textAnchor="middle"
                  >
                    {edge.label}
                  </SvgText>
                </G>
              );
            })}

            {STATES.map((state) => {
              const { x, y } = NODES[state];
              const chains = [a1State === state ? "A1" : null, a2State === state ? "A2" : null].filter(Boolean);
              const active = chains.length > 0;
              return (
                <G key={state} onPress={() => setSelected(state)}>
                  {active ? (
                    <Circle cx={x} cy={y} r={RADIUS + 5} stroke={highlight(state)} strokeWidth={3} fill="none" />
                  ) : null}
                  <Circle
                    cx={x}
                    cy={y}
                    r={RADIUS}
                    fill={colors.bgSurfaceElevated}
                    stroke={nodeStroke(state)}
                    strokeWidth={1.5}
                  />
                  {state === "qF" || state === "qT" ? (
                    <Circle cx={x} cy={y} r={RADIUS - 4} fill="none" stroke={nodeStroke(state)} strokeWidth={1.5} />
                  ) : null}
                  <SvgText
                    x={x}
                    y={y + 4}
                    fill={colors.inkPrimary}
                    fontSize={13}
                    fontWeight="700"
                    fontFamily={monoFont}
                    textAnchor="middle"
                  >
                    {state}
                  </SvgText>
                  {active ? (
                    <SvgText
                      x={x}
                      y={y - RADIUS - 11}
                      fill={colors.inkPrimary}
                      fontSize={11}
                      fontWeight="700"
                      fontFamily={monoFont}
                      textAnchor="middle"
                    >
                      {chains.join(" ")}
                    </SvgText>
                  ) : null}
                </G>
              );
            })}
          </Svg>
        </ScrollView>
      </View>

      {available > 0 && available < width ? (
        <Text style={styles.caption}>Swipe the diagram to see qF and qT.</Text>
      ) : null}
      <View style={styles.chips}>
        {STATES.map((state) => (
          <Pressable
            key={state}
            accessibilityRole="button"
            accessibilityLabel={`Describe state ${state}`}
            accessibilityState={{ selected: selected === state }}
            onPress={() => setSelected(selected === state ? null : state)}
            style={[styles.chip, selected === state && styles.chipSelected]}
          >
            <Text style={styles.chipText}>{state}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.caption}>{selected ? NODES[selected].description : "Select a state for its meaning."}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bgSubtle,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: 14,
    padding: spacing.md,
    gap: spacing.sm,
  },
  canvas: { flexGrow: 1, justifyContent: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: {
    minWidth: layout.touchTarget,
    minHeight: layout.touchTarget,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bgSurface,
  },
  chipSelected: { backgroundColor: colors.bgSurfaceElevated, borderColor: colors.brandBlueMid },
  chipText: { ...typography.codeTabular, color: colors.inkPrimary },
  caption: { ...typography.bodyDefault, color: colors.inkSecondary },
});
