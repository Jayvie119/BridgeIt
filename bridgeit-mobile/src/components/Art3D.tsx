/**
 * Small software 3D renderer over react-native-svg: rotate, cull, shade,
 * depth-sort, project. Decorative only; verdicts are always stated in text.
 */
import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import Svg, { Ellipse, Path } from "react-native-svg";
import { colors } from "../theme/tokens";
import { useReducedMotion } from "./Motion";

type Vec = readonly [number, number, number];

interface Face {
  readonly points: readonly Vec[];
  readonly normal: Vec;
  readonly color: string;
}

export type ArtKind = "rings" | "brokenRings" | "ring" | "cube" | "gem" | "stack" | "coins";

const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

function normalize([x, y, z]: Vec): Vec {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

/** Yaw about Y, then pitch about X. */
function rotate([x, y, z]: Vec, yaw: number, pitch: number): Vec {
  const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
  const z1 = z * Math.cos(yaw) - x * Math.sin(yaw);
  return [x1, y * Math.cos(pitch) - z1 * Math.sin(pitch), y * Math.sin(pitch) + z1 * Math.cos(pitch)];
}

/** A torus lying in the XY plane, optionally tipped into XZ. */
function torus(center: Vec, major: number, minor: number, flat: boolean, color: string): Face[] {
  const around = 24;
  const tube = 8;
  const orient = ([x, y, z]: Vec): Vec => (flat ? [x, z, y] : [x, y, z]);
  const point = (u: number, v: number): Vec => {
    const radius = major + minor * Math.cos(v);
    return add(center, orient([radius * Math.cos(u), radius * Math.sin(u), minor * Math.sin(v)]));
  };
  return Array.from({ length: around * tube }, (_, index) => {
    const u = (Math.floor(index / tube) / around) * Math.PI * 2;
    const v = ((index % tube) / tube) * Math.PI * 2;
    const du = (Math.PI * 2) / around;
    const dv = (Math.PI * 2) / tube;
    const mu = u + du / 2;
    const mv = v + dv / 2;
    return {
      points: [point(u, v), point(u + du, v), point(u + du, v + dv), point(u, v + dv)],
      normal: orient([Math.cos(mv) * Math.cos(mu), Math.cos(mv) * Math.sin(mu), Math.sin(mv)]),
      color,
    };
  });
}

function box(center: Vec, width: number, height: number, depth: number, color: string): Face[] {
  const corner = (x: number, y: number, z: number): Vec =>
    add(center, [(x * width) / 2, (y * height) / 2, (z * depth) / 2]);
  return [-1, 1].flatMap((s) => [
    { points: [corner(s, -1, -1), corner(s, 1, -1), corner(s, 1, 1), corner(s, -1, 1)], normal: [s, 0, 0], color },
    { points: [corner(-1, s, -1), corner(1, s, -1), corner(1, s, 1), corner(-1, s, 1)], normal: [0, s, 0], color },
    { points: [corner(-1, -1, s), corner(1, -1, s), corner(1, 1, s), corner(-1, 1, s)], normal: [0, 0, s], color },
  ]);
}

function gem(radius: number, color: string): Face[] {
  const sides = 6;
  const rim = (index: number): Vec => {
    const angle = (index / sides) * Math.PI * 2;
    return [radius * 0.8 * Math.cos(angle), 0, radius * 0.8 * Math.sin(angle)];
  };
  return [-1, 1].flatMap((s) =>
    Array.from({ length: sides }, (_, index) => {
      const a = rim(index);
      const b = rim(index + 1);
      const tip: Vec = [0, s * radius, 0];
      return { points: [a, b, tip], normal: normalize(add(add(a, b), tip)), color };
    }),
  );
}

function coin(center: Vec, radius: number, thickness: number, color: string): Face[] {
  const sides = 22;
  const edge = (index: number, y: number): Vec => {
    const angle = (index / sides) * Math.PI * 2;
    return add(center, [radius * Math.cos(angle), y, radius * Math.sin(angle)]);
  };
  const half = thickness / 2;
  const walls = Array.from({ length: sides }, (_, index): Face => {
    const angle = ((index + 0.5) / sides) * Math.PI * 2;
    return {
      points: [edge(index, -half), edge(index + 1, -half), edge(index + 1, half), edge(index, half)],
      normal: [Math.cos(angle), 0, Math.sin(angle)],
      color,
    };
  });
  const caps = [-half, half].map((y): Face => ({
    points: Array.from({ length: sides }, (_, index) => edge(index, y)),
    normal: [0, Math.sign(y), 0],
    color,
  }));
  return [...walls, ...caps];
}

/** Meshes are authored in a unit space of roughly [-1, 1]. */
function mesh(kind: ArtKind, primary: string, secondary: string): readonly Face[] {
  switch (kind) {
    case "rings":
      // Interlocked: each ring passes through the other.
      return [...torus([-0.28, 0, 0], 0.56, 0.15, false, primary), ...torus([0.28, 0, 0], 0.56, 0.15, true, secondary)];
    case "brokenRings":
      return [
        ...torus([-0.62, 0.14, 0], 0.46, 0.14, false, primary),
        ...torus([0.62, -0.14, 0], 0.46, 0.14, true, secondary),
      ];
    case "ring":
      return torus([0, 0, 0], 0.68, 0.22, true, primary);
    case "cube":
      return box([0, 0, 0], 1.15, 1.15, 1.15, primary);
    case "gem":
      return gem(0.98, primary);
    case "stack":
      return [
        ...box([0, -0.52, 0], 1.3, 0.28, 1.3, colors.frameBottomBorder),
        ...box([0, -0.04, 0], 1.3, 0.28, 1.3, secondary),
        ...box([0, 0.52, 0], 1.3, 0.28, 1.3, primary),
      ];
    case "coins":
      return [
        ...coin([-0.12, -0.48, 0], 0.72, 0.24, secondary),
        ...coin([0.1, -0.08, 0], 0.72, 0.24, secondary),
        ...coin([-0.04, 0.5, 0], 0.72, 0.24, primary),
      ];
  }
}

const LIGHT = normalize([-0.45, 0.75, 0.6]);

/** Diffuse term plus a tight highlight for a glossy finish. */
function shade(hex: string, normal: Vec): string {
  const lambert = Math.max(0, normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2]);
  const level = 0.32 + 0.78 * lambert;
  const gloss = Math.pow(lambert, 14) * 0.65;
  const channel = (offset: number) => {
    const base = parseInt(hex.slice(offset, offset + 2), 16) * Math.min(level, 1);
    return Math.round(base + (255 - base) * gloss);
  };
  return `rgb(${channel(1)},${channel(3)},${channel(5)})`;
}

/** Seconds elapsed, updated at `fps`; frozen under reduced motion. */
function useClock(fps: number): number {
  const reduced = useReducedMotion();
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (reduced) {
      setSeconds(0);
      return;
    }
    let frame = 0;
    let start: number | null = null;
    let last = 0;
    const tick = (now: number) => {
      start ??= now;
      if (now - last >= 1000 / fps) {
        last = now;
        setSeconds((now - start) / 1000);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [fps, reduced]);
  return seconds;
}

/** Closed shapes spin; ring pairs sway so the link stays readable. */
function pose(kind: ArtKind, t: number): { yaw: number; pitch: number } {
  if (kind === "rings" || kind === "brokenRings") {
    return { yaw: 0.45 + Math.sin(t * 0.7) * 0.5, pitch: 0.5 + Math.sin(t * 0.47) * 0.2 };
  }
  if (kind === "ring") return { yaw: t * 0.6, pitch: 0.75 + Math.sin(t * 0.8) * 0.2 };
  return { yaw: 0.65 + t * 0.55, pitch: 0.5 };
}

const CAMERA = 5;

interface Art3DProps {
  readonly kind: ArtKind;
  readonly size: number;
  readonly primary: string;
  readonly secondary?: string;
  /** Offsets the float cycle so neighbouring objects move independently. */
  readonly phase?: number;
}

export function Art3D({ kind, size, primary, secondary = primary, phase = 0 }: Art3DProps) {
  const faces = useMemo(() => mesh(kind, primary, secondary), [kind, primary, secondary]);
  const t = useClock(size > 100 ? 24 : 15) + phase;
  const { yaw, pitch } = pose(kind, t);
  const float = Math.sin(t * 1.3);
  // The ring pairs are wider than the unit space, so they are drawn smaller.
  const unit = size * (kind === "brokenRings" ? 0.29 : kind === "rings" ? 0.38 : 0.37);
  const middle = size / 2;

  const project = (point: Vec): string => {
    const [x, y, z] = rotate(point, yaw, pitch);
    const scale = (CAMERA / (CAMERA - z)) * unit;
    return `${(middle + x * scale).toFixed(1)} ${(middle - y * scale + float * size * 0.025).toFixed(1)}`;
  };

  const visible = faces
    .map((face, key) => ({
      key,
      face,
      normal: rotate(face.normal, yaw, pitch),
      depth: face.points.reduce((sum, point) => sum + rotate(point, yaw, pitch)[2], 0) / face.points.length,
    }))
    .filter((item) => item.normal[2] > -0.05)
    .sort((a, b) => a.depth - b.depth);

  return (
    <View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size}>
        <Ellipse
          cx={middle}
          cy={size * 0.93}
          rx={size * (0.26 - float * 0.02)}
          ry={size * 0.035}
          fill="#000000"
          opacity={0.28}
        />
        {visible.map(({ key, face, normal }) => {
          const fill = shade(face.color, normal);
          return (
            <Path
              key={key}
              d={`M${face.points.map(project).join("L")}Z`}
              fill={fill}
              // A hairline in the same colour hides anti-aliasing seams.
              stroke={fill}
              strokeWidth={0.6}
              strokeLinejoin="round"
            />
          );
        })}
      </Svg>
    </View>
  );
}
