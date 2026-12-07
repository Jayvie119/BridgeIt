import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { colors, layout, radii, spacing, typography } from "../theme/tokens";

interface DotMatrixProps {
  readonly rows: number;
  readonly columns: number;
  readonly dotSize?: number;
  readonly pitch?: number;
  readonly color?: string;
  readonly opacity?: number;
}

/** Decorative dot grid used by the strip icon and telemetry card corners. */
export function DotMatrix({
  rows,
  columns,
  dotSize = 2,
  pitch = 6,
  color = colors.brandBlueMid,
  opacity = 1,
}: DotMatrixProps) {
  const width = (columns - 1) * pitch + dotSize;
  const height = (rows - 1) * pitch + dotSize;
  return (
    <Svg width={width} height={height} opacity={opacity}>
      {Array.from({ length: rows * columns }, (_, index) => (
        <Circle
          key={index}
          cx={(index % columns) * pitch + dotSize / 2}
          cy={Math.floor(index / columns) * pitch + dotSize / 2}
          r={dotSize / 2}
          fill={color}
        />
      ))}
    </Svg>
  );
}

interface AnnouncementStripProps {
  readonly scenarioName: string;
  readonly onReset: () => void;
  readonly onOpenInspector: () => void;
}

export function AnnouncementStrip({ scenarioName, onReset, onOpenInspector }: AnnouncementStripProps) {
  return (
    <View style={styles.strip}>
      <View style={styles.summary}>
        <DotMatrix rows={4} columns={4} dotSize={4} pitch={6.6} color={colors.brandBlueLight} />
        <Text style={styles.copy} numberOfLines={2}>
          Offline Pre-Execution Mode · Zero gas spent · Scenario: {scenarioName}
        </Text>
      </View>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={onReset} style={styles.ghost}>
          <Text style={styles.ghostText}>Reset Trace</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onOpenInspector} style={styles.pill}>
          <Text style={styles.pillText}>Open Inspector ↗</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  summary: { flexDirection: "row", alignItems: "center", gap: spacing.md, flexGrow: 1, flexShrink: 1, flexBasis: 240 },
  copy: { ...typography.bodyDefault, color: colors.inkBody, flexShrink: 1 },
  actions: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginLeft: "auto" },
  ghost: { minHeight: layout.touchTarget, justifyContent: "center", paddingHorizontal: spacing.sm },
  ghostText: { fontSize: 12, fontWeight: "500", color: colors.inkSecondary },
  pill: {
    minHeight: layout.touchTarget,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    backgroundColor: colors.bgSurfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
  },
  pillText: { fontSize: 12, fontWeight: "600", color: colors.inkPrimary },
});
