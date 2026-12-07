/**
 * Shared motion primitives. Only opacity and transforms are animated, so
 * nothing shifts layout, and every effect is disabled under reduced motion.
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

const NATIVE_DRIVER = Platform.OS !== "web";
const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);

function initialPreference(): boolean {
  if (Platform.OS !== "web" || typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

const ReducedMotionContext = createContext(false);

export function MotionProvider({ children }: { readonly children: ReactNode }) {
  const [reduced, setReduced] = useState(initialPreference);
  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setReduced(value);
    });
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);
  return <ReducedMotionContext.Provider value={reduced}>{children}</ReducedMotionContext.Provider>;
}

export function useReducedMotion(): boolean {
  return useContext(ReducedMotionContext);
}

interface FadeInProps {
  readonly children: ReactNode;
  readonly delay?: number;
  /** Starting offset in px: positive rises into place, negative drops in. */
  readonly offset?: number;
  readonly duration?: number;
  /** Hold hidden until true (used for scroll reveal). */
  readonly visible?: boolean;
  readonly style?: StyleProp<ViewStyle>;
}

export function FadeIn({ children, delay = 0, offset = 14, duration = 420, visible = true, style }: FadeInProps) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(reduced ? 1 : 0)).current;

  useEffect(() => {
    if (reduced) {
      progress.setValue(1);
      return;
    }
    if (!visible) return;
    const animation = Animated.timing(progress, {
      toValue: 1,
      delay,
      duration,
      easing: EASE_OUT,
      useNativeDriver: NATIVE_DRIVER,
    });
    animation.start();
    return () => animation.stop();
  }, [reduced, visible, delay, duration, progress]);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [offset, 0] });
  return <Animated.View style={[style, { opacity: progress, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableLiftProps = Omit<PressableProps, "style" | "children"> & {
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly hoverStyle?: StyleProp<ViewStyle>;
  /** Pixels the control rises on pointer hover. */
  readonly lift?: number;
};

/** A button that rises on hover and compresses when pressed. */
export function PressableLift({ children, style, hoverStyle, lift = 3, disabled, ...rest }: PressableLiftProps) {
  const reduced = useReducedMotion();
  const hover = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(0)).current;
  const [hovered, setHovered] = useState(false);

  const animate = (value: Animated.Value, toValue: number) => {
    if (reduced) return;
    Animated.timing(value, { toValue, duration: 180, easing: EASE_OUT, useNativeDriver: NATIVE_DRIVER }).start();
  };

  const translateY = hover.interpolate({ inputRange: [0, 1], outputRange: [0, -lift] });
  const scale = press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.97] });

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled ?? false}
      onHoverIn={() => {
        if (disabled) return;
        setHovered(true);
        animate(hover, 1);
      }}
      onHoverOut={() => {
        setHovered(false);
        animate(hover, 0);
      }}
      onPressIn={() => animate(press, 1)}
      onPressOut={() => animate(press, 0)}
      style={[style, hovered && hoverStyle, { transform: [{ translateY }, { scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}

/** Tips its content toward the pointer in 3D (web pointers only). */
export function Tilt({
  children,
  degrees = 4,
  style,
}: {
  readonly children: ReactNode;
  readonly degrees?: number;
  readonly style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<View>(null);
  const tilt = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const enabled = Platform.OS === "web" && !reduced;

  const settle = (x: number, y: number) => {
    Animated.spring(tilt, { toValue: { x, y }, friction: 7, tension: 60, useNativeDriver: NATIVE_DRIVER }).start();
  };
  const range = { inputRange: [-1, 1] };

  return (
    <View
      ref={ref}
      style={style}
      onPointerMove={(event) => {
        if (!enabled) return;
        const { clientX, clientY } = event.nativeEvent;
        ref.current?.measureInWindow((left, top, width, height) => {
          if (width <= 0 || height <= 0) return;
          const clamp = (value: number) => Math.max(-1, Math.min(1, value));
          settle(clamp(((clientX - left) / width) * 2 - 1), clamp(((clientY - top) / height) * 2 - 1));
        });
      }}
      onPointerLeave={() => settle(0, 0)}
    >
      <Animated.View
        style={[
          styles.tilt,
          {
            transform: [
              { perspective: 1100 },
              { rotateX: tilt.y.interpolate({ ...range, outputRange: [`${degrees}deg`, `${-degrees}deg`] }) },
              { rotateY: tilt.x.interpolate({ ...range, outputRange: [`${-degrees}deg`, `${degrees}deg`] }) },
            ],
          },
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}

/** A 0 → 1 value that repeats; stays at `rest` under reduced motion. */
export function useLoop(duration: number, { yoyo = false, rest = 0 }: { yoyo?: boolean; rest?: number } = {}) {
  const reduced = useReducedMotion();
  const value = useRef(new Animated.Value(rest)).current;

  useEffect(() => {
    if (reduced) {
      value.setValue(rest);
      return;
    }
    value.setValue(0);
    const timing = (toValue: number) =>
      Animated.timing(value, {
        toValue,
        duration,
        easing: yoyo ? Easing.inOut(Easing.sin) : Easing.linear,
        useNativeDriver: NATIVE_DRIVER,
      });
    const loop = Animated.loop(yoyo ? Animated.sequence([timing(1), timing(0)]) : timing(1));
    loop.start();
    return () => loop.stop();
  }, [reduced, duration, yoyo, rest, value]);

  return value;
}

/** Briefly enlarges its content whenever `signature` changes. */
export function PulseOnChange({ signature, children }: { readonly signature: string; readonly children: ReactNode }) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const previous = useRef(signature);

  useEffect(() => {
    if (previous.current === signature) return;
    previous.current = signature;
    if (reduced) return;
    scale.setValue(1.06);
    Animated.spring(scale, { toValue: 1, friction: 5, tension: 120, useNativeDriver: NATIVE_DRIVER }).start();
  }, [signature, reduced, scale]);

  return <Animated.View style={[styles.pulse, { transform: [{ scale }] }]}>{children}</Animated.View>;
}

/** Counts from 0 to `to` once `visible` becomes true. */
export function useCountUp(to: number, visible: boolean): number {
  const reduced = useReducedMotion();
  const [current, setCurrent] = useState(reduced ? to : 0);

  useEffect(() => {
    if (reduced) {
      setCurrent(to);
      return;
    }
    if (!visible) return;
    const value = new Animated.Value(0);
    const id = value.addListener(({ value: next }) => setCurrent(Math.round(next)));
    const animation = Animated.timing(value, {
      toValue: to,
      duration: 900,
      easing: EASE_OUT,
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      if (finished) setCurrent(to);
    });
    return () => {
      animation.stop();
      value.removeListener(id);
    };
  }, [to, visible, reduced]);

  return current;
}

interface GlowProps {
  /** Unique on screen: SVG gradient ids are document-wide on web. */
  readonly id: string;
  readonly color: string;
  readonly size: number;
  readonly duration: number;
  readonly travel: number;
  readonly style: StyleProp<ViewStyle>;
}

/** Soft radial light that drifts slowly behind hero content. */
export function DriftingGlow({ id, color, size, duration, travel, style }: GlowProps) {
  const progress = useLoop(duration, { yoyo: true, rest: 0.5 });
  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [-travel, travel] });
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [travel / 3, -travel / 3] });
  return (
    <View style={[styles.glow, style]} pointerEvents="none">
      <Animated.View style={{ transform: [{ translateX }, { translateY }] }}>
        <Svg width={size} height={size}>
          <Defs>
            <RadialGradient id={id} cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor={color} stopOpacity="0.45" />
              <Stop offset="1" stopColor={color} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  pulse: { alignSelf: "flex-start" },
  tilt: { flexGrow: 1 },
  glow: { position: "absolute" },
});
