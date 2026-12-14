import * as THREE from 'three';
import { geoToWorld, type Heightmap } from './terrain';

/*
  The line of ascent from Rifugio Tuckett to the Bocca di Tuckett, baked by
  scripts/bake-route.py on the LiDAR terrain. The page scroll moves the skier
  along it.
*/

export interface Route {
  /** Points every ~2 m, in world x, z. */
  points: THREE.Vector2[];
  length: number;
  /** Position and direction of travel at `distance` metres from the start. */
  at(distance: number): { pos: THREE.Vector2; tangent: THREE.Vector2 };
}

function chaikin(points: THREE.Vector2[]): THREE.Vector2[] {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) return points;
  const out = [first];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (!a || !b) continue;
    out.push(a.clone().lerp(b, 0.25), a.clone().lerp(b, 0.75));
  }
  out.push(last);
  return out;
}

function makeRoute(raw: THREE.Vector2[]): Route {
  let smooth = raw;
  for (let i = 0; i < 3; i++) smooth = chaikin(smooth);
  // Resample at a constant 2 m step.
  const points: THREE.Vector2[] = [];
  let carry = 0;
  for (let i = 0; i < smooth.length - 1; i++) {
    const a = smooth[i];
    const b = smooth[i + 1];
    if (!a || !b) continue;
    const seg = a.distanceTo(b);
    for (let d = carry; d < seg; d += 2)
      points.push(a.clone().lerp(b, d / seg));
    carry = (carry - seg) % 2;
    if (carry < 0) carry += 2;
  }
  const end = smooth.at(-1);
  if (end) points.push(end);
  const length = (points.length - 1) * 2;
  const clampIndex = (i: number) => Math.min(points.length - 1, Math.max(0, i));
  const fallback = new THREE.Vector2();
  return {
    points,
    length,
    at(distance) {
      const f = Math.min(length, Math.max(0, distance)) / 2;
      const i = Math.floor(f);
      const a = points[clampIndex(i)] ?? fallback;
      const b = points[clampIndex(i + 1)] ?? a;
      const pos = a.clone().lerp(b, f - i);
      // Direction over the next 24 m: steady through the kick turns.
      const ahead = points[clampIndex(i + 12)] ?? b;
      const behind = points[clampIndex(i - 2)] ?? a;
      const tangent = ahead.clone().sub(behind);
      if (tangent.lengthSq() < 1e-6) tangent.set(0, -1);
      return { pos, tangent: tangent.normalize() };
    },
  };
}

export async function loadRoute(
  map: Heightmap,
  from: THREE.Vector2,
  to: THREE.Vector2,
): Promise<Route> {
  try {
    const data = await $fetch<{ points: [number, number][] }>(
      '/terrain/route.json',
    );
    const pts = data.points.map(([lat, lon]) => geoToWorld(map.meta, lat, lon));
    if (pts.length > 2) return makeRoute(pts);
  } catch {
    // Fall through to the straight line.
  }
  return makeRoute([from.clone(), from.clone().lerp(to, 0.5), to.clone()]);
}
