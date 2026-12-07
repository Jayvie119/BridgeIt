import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { FadeIn, MotionProvider, PressableLift } from "./src/components/Motion";
import { TRANSITION_RULES } from "./src/engine/pda";
import { NORMAL_TRANSFER, SCENARIOS, type ScenarioId } from "./src/engine/scenarios";
import type { RuleId } from "./src/engine/types";
import { DEFAULT_BOUND, normalizeBound, verifyBridgeTrace } from "./src/engine/verifier";
import { InspectorScreen } from "./src/screens/InspectorScreen";
import { LandingScreen } from "./src/screens/LandingScreen";
import { ModelScreen } from "./src/screens/ModelScreen";
import { BoundStepper, VerifierScreen } from "./src/screens/VerifierScreen";
import { colors, layout, radii, spacing, typography } from "./src/theme/tokens";

type Tab = "verify" | "inspector" | "model";

const TABS: readonly { id: Tab; label: string; mobileLabel: string; icon: string }[] = [
  {
    id: "verify",
    label: "Verify",
    mobileLabel: "Verify",
    icon: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5",
  },
  {
    id: "inspector",
    label: "Inspector",
    mobileLabel: "Inspector",
    icon: "M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5",
  },
  {
    id: "model",
    label: "Model",
    mobileLabel: "CPDA Model",
    icon: "M6 8.5v7M8.5 6H13a5 5 0 0 1 5 5v4.5M6 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 15.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM18 15.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  },
];

function Icon({ d, color, size = 20 }: { readonly d: string; readonly color: string; readonly size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={d} stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** Two interlocking nodes: A1 ↔ A2. */
function Monogram() {
  return (
    <Svg width={28} height={28} viewBox="0 0 28 28" accessibilityLabel="BridgeIt">
      <Circle cx={10} cy={14} r={7} stroke={colors.ctaPrimaryBg} strokeWidth={2.4} fill="none" />
      <Circle cx={18} cy={14} r={7} stroke={colors.ctaPrimaryBg} strokeWidth={2.4} fill="none" />
    </Svg>
  );
}

function NavItem({
  tab,
  active,
  wide,
  onPress,
}: {
  readonly tab: (typeof TABS)[number];
  readonly active: boolean;
  readonly wide: boolean;
  readonly onPress: () => void;
}) {
  return (
    <PressableLift
      lift={2}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      aria-selected={active}
      onPress={onPress}
      style={[wide ? styles.railItem : styles.tabItem, active && styles.navActive]}
    >
      <Icon d={tab.icon} color={active ? colors.ctaPrimaryBg : colors.inkMuted} />
      <Text style={[styles.navLabel, active && { color: colors.ctaPrimaryBg }]}>
        {wide ? tab.label : tab.mobileLabel}
      </Text>
    </PressableLift>
  );
}

interface PaletteEntry {
  readonly key: string;
  readonly title: string;
  readonly detail: string;
  readonly onPress: () => void;
}

/** Ctrl+K palette: jump to a scenario or a transition rule. */
function CommandPalette({
  entries,
  onClose,
}: {
  readonly entries: readonly PaletteEntry[];
  readonly onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const matches = entries.filter((entry) => `${entry.title} ${entry.detail}`.toLowerCase().includes(needle));
  const run = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    entry.onPress();
    onClose();
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.scrim}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={styles.palette}>
          <TextInput
            autoFocus
            accessibilityLabel="Jump to scenario or rule"
            placeholder="Jump to scenario or rule…"
            placeholderTextColor={colors.inkMuted}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => run(matches[0])}
            style={styles.paletteInput}
          />
          <ScrollView keyboardShouldPersistTaps="handled">
            {matches.map((entry) => (
              <Pressable
                key={entry.key}
                accessibilityRole="button"
                onPress={() => run(entry)}
                style={styles.paletteRow}
              >
                <Text style={styles.paletteTitle}>{entry.title}</Text>
                <Text style={styles.paletteDetail} numberOfLines={1}>
                  {entry.detail}
                </Text>
              </Pressable>
            ))}
            {matches.length === 0 ? <Text style={[styles.paletteDetail, styles.paletteRow]}>No matches.</Text> : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function Shell() {
  const { width } = useWindowDimensions();
  const wide = width >= layout.wideBreakpoint;

  const [selectedScenarioId, setSelectedScenarioId] = useState<ScenarioId>(NORMAL_TRANSFER.id);
  const [traceText, setTraceText] = useState(NORMAL_TRANSFER.trace);
  const [boundK, setBoundK] = useState(DEFAULT_BOUND);
  const [activeTab, setActiveTab] = useState<Tab>("verify");
  const [stepIndex, setStepIndex] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [showLanding, setShowLanding] = useState(true);
  const scrollRef = useRef<ScrollView>(null);

  const result = useMemo(() => verifyBridgeTrace(traceText, boundK), [traceText, boundK]);
  // A smaller bound can shorten the trace under the current position.
  const clampedStep = Math.min(stepIndex, result.steps.length);

  const scenario = SCENARIOS.find((candidate) => candidate.id === selectedScenarioId) ?? NORMAL_TRANSFER;
  const scenarioName = traceText === scenario.trace ? scenario.name : `${scenario.name} (edited)`;

  const changeTrace = (next: string) => {
    setTraceText(next);
    setStepIndex(0);
  };
  const selectScenario = (id: ScenarioId) => {
    const next = SCENARIOS.find((candidate) => candidate.id === id) ?? NORMAL_TRANSFER;
    setSelectedScenarioId(next.id);
    setBoundK(next.boundK);
    changeTrace(next.trace);
  };
  const changeBound = (next: number) => setBoundK(normalizeBound(next));
  const openTab = (tab: Tab) => {
    setShowLanding(false);
    setActiveTab(tab);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };
  const inspectOutcome = () => {
    setStepIndex(result.violatingStep?.stepIndex ?? result.steps.length);
    openTab("inspector");
  };
  const jumpToRule = (rule: RuleId) => {
    const hit = result.steps.find((step) => step.rulesApplied.includes(rule));
    if (hit) setStepIndex(hit.stepIndex);
    openTab("model");
  };

  useEffect(() => {
    if (Platform.OS !== "web") return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    // Capture phase: react-native-web stops keydown from bubbling out of inputs.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  const paletteEntries: PaletteEntry[] = [
    ...SCENARIOS.map((item) => ({
      key: item.id,
      title: item.name,
      detail: item.summary,
      onPress: () => {
        selectScenario(item.id);
        openTab("verify");
      },
    })),
    ...TRANSITION_RULES.map((rule) => ({
      key: rule.id,
      title: `${rule.id}  ${rule.formula}`,
      detail: rule.meaning,
      onPress: () => jumpToRule(rule.id),
    })),
  ];

  const content = (
    <ScrollView
      ref={scrollRef}
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Keyed by tab so each screen transitions in. */}
      <FadeIn key={activeTab} offset={10} duration={320} style={styles.screen}>
        {activeTab === "verify" ? (
          <VerifierScreen
            wide={wide}
            result={result}
            selectedScenarioId={selectedScenarioId}
            scenarioName={scenarioName}
            traceText={traceText}
            boundK={boundK}
            onSelectScenario={selectScenario}
            onChangeTrace={changeTrace}
            onChangeBound={changeBound}
            onReset={() => changeTrace(scenario.trace)}
            onOpenInspector={() => openTab("inspector")}
            onInspectOutcome={inspectOutcome}
          />
        ) : activeTab === "inspector" ? (
          <InspectorScreen result={result} stepIndex={clampedStep} onChangeStep={setStepIndex} />
        ) : (
          <ModelScreen result={result} stepIndex={clampedStep} />
        )}
      </FadeIn>
    </ScrollView>
  );

  const navItems = TABS.map((tab) => (
    <NavItem key={tab.id} tab={tab} wide={wide} active={activeTab === tab.id} onPress={() => openTab(tab.id)} />
  ));

  return (
    <SafeAreaView style={styles.root} edges={["top", "left", "right", "bottom"]}>
      <StatusBar style="light" />
      {showLanding ? (
        <LandingScreen
          wide={wide}
          onLaunch={() => openTab("verify")}
          onOpenModel={() => openTab("model")}
          onOpenScenario={(id) => {
            selectScenario(id);
            openTab("verify");
          }}
        />
      ) : wide ? (
        <View style={styles.desktop}>
          <View style={styles.rail}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to landing page"
              onPress={() => setShowLanding(true)}
              style={styles.homeButton}
            >
              <Monogram />
            </Pressable>
            <View style={styles.railItems}>{navItems}</View>
          </View>
          <View style={styles.main}>
            <View style={styles.utilityBar}>
              <View style={styles.utilitySide} />
              <Pressable accessibilityRole="button" onPress={() => setPaletteOpen(true)} style={styles.commandPill}>
                <Icon d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4 4" color={colors.inkMuted} size={16} />
                <Text style={styles.commandText} numberOfLines={1}>
                  Jump to scenario or rule…
                </Text>
                <View style={styles.keycap}>
                  <Text style={styles.keycapText}>Ctrl+K</Text>
                </View>
              </Pressable>
              <View style={[styles.utilitySide, styles.utilityRight]}>
                <BoundStepper boundK={boundK} onChange={changeBound} />
              </View>
            </View>
            {content}
          </View>
        </View>
      ) : (
        <View style={styles.main}>
          <View style={styles.mobileHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to landing page"
              onPress={() => setShowLanding(true)}
              style={styles.homeRow}
            >
              <Monogram />
              <Text style={styles.brand}>BridgeIt</Text>
            </Pressable>
            {width >= 360 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>OFFLINE CPDA</Text>
              </View>
            ) : null}
            <View style={styles.headerRight}>
              <BoundStepper boundK={boundK} onChange={changeBound} compact />
            </View>
          </View>
          {content}
          <View style={styles.tabBar} accessibilityRole="tablist">
            {navItems}
          </View>
        </View>
      )}
      {paletteOpen ? <CommandPalette entries={paletteEntries} onClose={() => setPaletteOpen(false)} /> : null}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MotionProvider>
        <Shell />
      </MotionProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgCanvas },
  desktop: { flex: 1, flexDirection: "row" },
  main: { flex: 1 },
  screen: { gap: spacing.lg },
  homeButton: { width: layout.touchTarget, height: layout.touchTarget, alignItems: "center", justifyContent: "center" },
  homeRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: layout.touchTarget },
  scroll: { flex: 1, backgroundColor: colors.bgCanvas },
  content: {
    width: "100%",
    maxWidth: layout.contentMaxWidth,
    alignSelf: "center",
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  rail: {
    width: layout.railWidth,
    alignItems: "center",
    paddingVertical: spacing.lg,
    gap: spacing.xl,
    backgroundColor: colors.bgSidebar,
    borderRightWidth: 1,
    borderRightColor: colors.borderSubtle,
  },
  railItems: { gap: spacing.sm },
  railItem: { width: 64, height: 56, borderRadius: 10, alignItems: "center", justifyContent: "center", gap: 3 },
  tabItem: { flex: 1, minHeight: 48, borderRadius: 10, alignItems: "center", justifyContent: "center", gap: 3 },
  navActive: { backgroundColor: colors.bgSurfaceElevated },
  navLabel: { fontSize: 11, fontWeight: "600", color: colors.inkSecondary },
  utilityBar: {
    height: layout.utilityBarHeight,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  utilitySide: { flex: 1 },
  utilityRight: { alignItems: "flex-end" },
  commandPill: {
    flex: 2,
    maxWidth: 380,
    minHeight: layout.touchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.md,
  },
  commandText: { ...typography.bodyDefault, color: colors.inkSecondary, flex: 1 },
  keycap: { backgroundColor: colors.bgKeycap, borderRadius: radii.sm, paddingHorizontal: 6, paddingVertical: 2 },
  keycapText: { fontSize: 10, color: colors.inkSecondary },
  mobileHeader: {
    height: layout.mobileHeaderHeight,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  brand: { fontSize: 16, fontWeight: "700", color: colors.inkPrimary },
  badge: {
    backgroundColor: colors.bgSurfaceElevated,
    borderRadius: radii.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: { fontSize: 9, fontWeight: "700", letterSpacing: 0.5, color: colors.brandBlueLight },
  headerRight: { marginLeft: "auto" },
  tabBar: {
    height: layout.tabBarHeight,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.bgSidebar,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  scrim: { flex: 1, backgroundColor: colors.scrim, alignItems: "center", padding: spacing.lg, paddingTop: 80 },
  palette: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "80%",
    backgroundColor: colors.bgSurfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.xl,
    overflow: "hidden",
  },
  paletteInput: {
    ...typography.bodyDefault,
    color: colors.inkPrimary,
    minHeight: layout.touchTarget,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderStrong,
  },
  paletteRow: {
    minHeight: layout.touchTarget,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  paletteTitle: { ...typography.codeTrace, color: colors.inkPrimary },
  paletteDetail: { fontSize: 12, color: colors.inkSecondary },
});
