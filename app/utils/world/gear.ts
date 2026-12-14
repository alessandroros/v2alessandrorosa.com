import * as THREE from 'three';
import { heightAt, type Heightmap } from './terrain';

/*
  First person, skinning up from Rifugio Tuckett towards the Bocca di
  Tuckett: yellow freeride touring skis, poles, the skin track ahead and a
  SAT-style signpost whose plates lead to the sections of the site.
  Everything here lives in "rig" space: origin on the snow under the skier,
  -z forward along the track, metres.
*/

export type PropId =
  | 'about'
  | 'route'
  | 'logbook'
  | 'projects'
  | 'stack'
  | 'contact';

const PLATES: { id: PropId; title: string; note: string; time: string }[] = [
  {
    id: 'route',
    title: 'The route',
    note: 'career, pitch by pitch',
    time: '12 yrs',
  },
  { id: 'logbook', title: 'Libro di vetta', note: 'blog', time: '5 min' },
  { id: 'projects', title: 'Projects', note: 'side projects', time: '30 min' },
  { id: 'stack', title: 'Stack', note: 'the gear I carry', time: '10 min' },
  { id: 'about', title: 'About', note: "who's skinning up", time: '2 min' },
  { id: 'contact', title: 'Contact', note: 'radio the hut', time: '1 min' },
];

function canvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/* ------------------------------------------------------------- skis */

/** Yellow freeride topsheet, tip at the top of the canvas. */
function topsheet() {
  return canvasTexture(128, 2048, (ctx) => {
    ctx.fillStyle = '#ecfa6b';
    ctx.fillRect(0, 0, 128, 2048);
    // Black tip and tail caps.
    ctx.fillStyle = '#121212';
    ctx.fillRect(0, 0, 128, 150);
    ctx.fillRect(0, 1930, 128, 118);
    // A dark geometric band below the tip.
    ctx.strokeStyle = '#121212';
    ctx.lineWidth = 6;
    for (let y = 190; y < 560; y += 46) {
      ctx.beginPath();
      ctx.moveTo(0, y + 30);
      ctx.lineTo(64, y);
      ctx.lineTo(128, y + 30);
      ctx.stroke();
    }
    // Thin edge lines and a centre stripe towards the tail.
    ctx.fillRect(4, 150, 3, 1780);
    ctx.fillRect(121, 150, 3, 1780);
    ctx.fillRect(60, 1250, 8, 680);
    // Snow dust thrown on the shovel by the last steps.
    let seed = 7;
    const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 900; i++) {
      const y = 150 + Math.pow(r(), 2.2) * 620;
      const a = 0.35 + r() * 0.6;
      ctx.fillStyle = `rgba(250,252,255,${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(r() * 128, y, 1 + r() * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function skiGeometry() {
  const length = 1.84;
  const geometry = new THREE.BoxGeometry(0.12, 0.018, length, 1, 1, 90);
  const pos = geometry.getAttribute('position');
  for (let k = 0; k < pos.count; k++) {
    const z = pos.getZ(k);
    const u = (z + length / 2) / length; // 0 tip, 1 tail
    // Sidecut: wide shovel, narrower waist, slightly narrower tail.
    let half =
      0.054 +
      0.016 * Math.pow(Math.abs(u - 0.5) * 2, 2) -
      (u > 0.5 ? 0.004 : 0);
    // Rounded tip and tail.
    half *= Math.sqrt(Math.min(1, u / 0.035, (1 - u) / 0.03));
    pos.setX(k, Math.sign(pos.getX(k)) * half);
    // Rocker in the shovel, a lower twin tail.
    let lift = 0;
    if (u < 0.2) lift = 0.075 * Math.pow((0.2 - u) / 0.2, 2);
    if (u > 0.9) lift = 0.03 * Math.pow((u - 0.9) / 0.1, 2);
    pos.setY(k, pos.getY(k) + lift);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function buildSki(top: THREE.Texture, onFoot = true, yellowBase = false) {
  const g = new THREE.Group();
  const side = new THREE.MeshStandardMaterial({
    color: '#141414',
    roughness: 0.5,
  });
  // A touch of self-illumination keeps the #ECFA6B topsheet vivid under any
  // sky; lit only by an overcast sky and tone mapping it turns olive.
  // Glossy, clear-coated topsheet that mirrors the sky like a real ski.
  const sheet = new THREE.MeshPhysicalMaterial({
    map: top,
    roughness: 0.45,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: top,
    emissiveIntensity: 0.2,
  });
  const base = new THREE.MeshStandardMaterial({
    color: '#2a2a2a',
    roughness: 0.9,
  });
  const ski = new THREE.Mesh(skiGeometry(), [
    side,
    side,
    sheet,
    yellowBase ? sheet : base,
    side,
    side,
  ]);
  ski.position.set(0, 0.05, -0.32);
  g.add(ski);
  // Skin tip clip.
  const clip = new THREE.Mesh(
    new THREE.TorusGeometry(0.035, 0.004, 6, 16, Math.PI),
    new THREE.MeshStandardMaterial({
      color: '#b9bdc2',
      metalness: 0.8,
      roughness: 0.3,
    }),
  );
  clip.position.set(0, 0.095, -1.22);
  clip.rotation.x = -0.3;
  g.add(clip);
  // Touring boot toe and binding, mostly out of frame.
  const boot = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.13, 0.32),
    new THREE.MeshStandardMaterial({ color: '#1d1f22', roughness: 0.6 }),
  );
  boot.position.set(0, 0.09, 0.1);
  if (onFoot) g.add(boot);
  return g;
}

const POLE_YELLOW = '#ecfa6b';

/**
 * A two-section touring pole, built along the line from the hand to the
 * planted tip: foam grip extension, yellow lacquered shaft with a black
 * lever lock and graphics, small black powder basket, carbide tip in the snow.
 */
function buildPole(hand: THREE.Vector3, tip: THREE.Vector3) {
  const g = new THREE.Group();
  const dir = new THREE.Vector3().subVectors(tip, hand);
  const length = dir.length();
  g.position.copy(hand);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());

  const yellow = new THREE.MeshPhysicalMaterial({
    color: POLE_YELLOW,
    roughness: 0.4,
    clearcoat: 1,
    clearcoatRoughness: 0.15,
    emissive: new THREE.Color(POLE_YELLOW),
    emissiveIntensity: 0.15,
  });
  const black = new THREE.MeshStandardMaterial({
    color: '#141414',
    roughness: 0.6,
  });
  const metal = new THREE.MeshStandardMaterial({
    color: '#9aa0a6',
    metalness: 0.8,
    roughness: 0.3,
  });

  // Segment helper: a cylinder from `from` to `to` metres down the pole.
  const segment = (
    from: number,
    to: number,
    r0: number,
    r1: number,
    mat: THREE.Material,
    sides = 14,
  ) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(r0, r1, to - from, sides),
      mat,
    );
    m.position.y = -(from + to) / 2;
    g.add(m);
    return m;
  };

  const lock = length * 0.55;
  segment(0, 0.3, 0.014, 0.013, black); // foam grip extension
  segment(0.3, lock, 0.0095, 0.0095, yellow);
  segment(lock - 0.012, lock + 0.035, 0.0125, 0.0115, black); // lever lock
  segment(lock + 0.035, length - 0.06, 0.0078, 0.0074, yellow);
  for (const at of [0.42, lock + 0.18, lock + 0.24])
    segment(at, at + 0.012, 0.0101, 0.0101, black);

  // Powder basket: a shallow black cup a little above the tip.
  const cup = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.008, 0),
        new THREE.Vector2(0.03, -0.004),
        new THREE.Vector2(0.05, -0.016),
        new THREE.Vector2(0.052, -0.02),
      ],
      20,
    ),
    black,
  );
  cup.position.y = -(length - 0.1);
  g.add(cup);
  segment(length - 0.06, length, 0.0045, 0.0015, metal, 8); // carbide tip
  return g;
}

/* --------------------------------------------------------- signpost */

function plateShape(width: number, height: number, tip: number, left: boolean) {
  const s = new THREE.Shape();
  const x0 = left ? tip : 0;
  const x1 = left ? width + tip : width;
  s.moveTo(x0, 0);
  s.lineTo(x1, 0);
  if (!left) s.lineTo(x1 + tip, height / 2);
  s.lineTo(x1, height);
  s.lineTo(x0, height);
  if (left) s.lineTo(0, height / 2);
  s.closePath();
  return s;
}

function plateTexture(
  title: string,
  note: string,
  time: string,
  left: boolean,
) {
  return canvasTexture(1024, 200, (ctx) => {
    ctx.fillStyle = '#f7f6f1';
    ctx.fillRect(0, 0, 1024, 200);
    // SAT colours on the arrow end: red, white, red.
    const band = left ? 0 : 1024 - 170;
    ctx.fillStyle = '#c8241b';
    ctx.fillRect(band, 0, 170, 200);
    ctx.fillStyle = '#f7f6f1';
    ctx.fillRect(band + 57, 0, 56, 200);
    ctx.fillStyle = '#1a1a1a';
    const x = left ? 200 : 40;
    ctx.font = '700 78px "Inter", Helvetica, Arial, sans-serif';
    ctx.fillText(title.toUpperCase(), x, 92);
    ctx.font = '42px "Inter", Helvetica, Arial, sans-serif';
    ctx.fillStyle = '#4a4a4a';
    ctx.fillText(note, x, 158);
    ctx.font = '700 46px "JetBrains Mono", Menlo, monospace';
    ctx.fillStyle = '#1a1a1a';
    const tw = ctx.measureText(time).width;
    ctx.fillText(time, left ? 1024 - 40 - tw : 1024 - 200 - tw, 158);
  });
}

function headerTexture() {
  return canvasTexture(1024, 240, (ctx) => {
    ctx.fillStyle = '#f7f6f1';
    ctx.fillRect(0, 0, 1024, 240);
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, 996, 212);
    ctx.fillStyle = '#1a1a1a';
    ctx.textAlign = 'center';
    ctx.font = '700 84px "Inter", Helvetica, Arial, sans-serif';
    ctx.fillText('RIFUGIO TUCKETT', 512, 118);
    ctx.font = '48px "JetBrains Mono", Menlo, monospace';
    ctx.fillText('2272 m · SAT', 512, 190);
  });
}

function shapeUvs(geometry: THREE.ShapeGeometry) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox ?? new THREE.Box3();
  const pos = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let k = 0; k < pos.count; k++) {
    uv.setXY(
      k,
      (pos.getX(k) - box.min.x) / (box.max.x - box.min.x),
      (pos.getY(k) - box.min.y) / (box.max.y - box.min.y),
    );
  }
}

function buildSignpost() {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({
    color: '#8d9399',
    metalness: 0.7,
    roughness: 0.45,
  });
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 2.9, 12),
    metal,
  );
  post.position.y = 1.45;
  g.add(post);

  const header = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.21),
    new THREE.MeshStandardMaterial({
      map: headerTexture(),
      roughness: 0.6,
      side: THREE.DoubleSide,
    }),
  );
  header.position.set(0, 2.68, 0.035);
  g.add(header);

  const plates: THREE.Object3D[] = [];
  const width = 0.86;
  const height = 0.18;
  const tip = 0.12;
  PLATES.forEach((p, i) => {
    const left = i % 2 === 1;
    const geometry = new THREE.ShapeGeometry(
      plateShape(width, height, tip, left),
    );
    shapeUvs(geometry);
    const mat = new THREE.MeshStandardMaterial({
      map: plateTexture(p.title, p.note, p.time, left),
      roughness: 0.55,
      side: THREE.DoubleSide,
      emissive: new THREE.Color('#000000'),
    });
    const plate = new THREE.Mesh(geometry, mat);
    const group = new THREE.Group();
    group.userData.id = p.id;
    group.add(plate);
    // Plates hang off the post, pointing alternately right and left.
    group.position.set(
      left ? -(width + tip) + 0.02 : -0.02,
      2.33 - i * 0.24,
      0.04,
    );
    g.add(group);
    plates.push(group);
  });
  return { group: g, plates };
}

/* -------------------------------------------------------- skin track */

/**
 * Two grooves in the snow along the route, from the skier's feet to the
 * pass. Built in world space.
 */
export function buildSkinTrack(map: Heightmap, centre: THREE.Vector2[]) {
  const positions: number[] = [];
  const indices: number[] = [];
  const grooves = [-0.12, 0.12];
  const half = 0.045;
  for (const g of grooves) {
    const start = positions.length / 3;
    centre.forEach((c, i) => {
      const next = centre[Math.min(centre.length - 1, i + 1)] ?? c;
      const prev = centre[Math.max(0, i - 1)] ?? c;
      const t = new THREE.Vector2().subVectors(next, prev).normalize();
      const n = new THREE.Vector2(-t.y, t.x);
      // Just above the snow; the polygon offset keeps it from z-fighting.
      const lift = 0.05;
      for (const o of [g - half, g + half]) {
        const p = c.clone().addScaledVector(n, o);
        positions.push(p.x, heightAt(map, p.x, p.y) + lift, p.y);
      }
    });
    for (let i = 0; i < centre.length - 1; i++) {
      const a = start + i * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshLambertMaterial({
      color: '#8f9cb0',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    }),
  );
  mesh.name = 'skin-track';
  return mesh;
}

/* --------------------------------------------------------------- rig */

/** Footprints kicked into the snow where the skis come off. */
export function buildBootTrack(map: Heightmap, centre: THREE.Vector2[]) {
  const positions: number[] = [];
  const indices: number[] = [];
  let side = 1;
  for (let i = 0; i < centre.length - 1; i++) {
    const a = centre[i];
    const b = centre[i + 1];
    if (!a || !b) continue;
    const t = new THREE.Vector2().subVectors(b, a).normalize();
    const n = new THREE.Vector2(-t.y, t.x);
    for (const f of [0, 0.3, 0.6, 0.9]) {
      const c = a
        .clone()
        .lerp(b, f)
        .addScaledVector(n, 0.13 * side);
      side = -side;
      const start = positions.length / 3;
      for (const [dn, dt] of [
        [-0.07, -0.16],
        [0.07, -0.16],
        [-0.07, 0.16],
        [0.07, 0.16],
      ] as const) {
        const p = c.clone().addScaledVector(n, dn).addScaledVector(t, dt);
        positions.push(p.x, heightAt(map, p.x, p.y) + 0.05, p.y);
      }
      indices.push(
        start,
        start + 2,
        start + 1,
        start + 1,
        start + 2,
        start + 3,
      );
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshLambertMaterial({
      color: '#7f8ca1',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    }),
  );
  mesh.name = 'boot-track';
  return mesh;
}

/** A touring boot with a steel crampon strapped on, toe towards -z. */
function buildCramponBoot() {
  const g = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({
    color: '#1d1f22',
    roughness: 0.55,
  });
  const accent = new THREE.MeshStandardMaterial({
    color: POLE_YELLOW,
    roughness: 0.5,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: '#b5bac0',
    metalness: 0.85,
    roughness: 0.3,
  });
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.31), shell);
  foot.position.set(0, 0.085, 0);
  const toe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.1, 12, 1, false, 0, Math.PI),
    shell,
  );
  toe.rotation.y = Math.PI / 2;
  toe.position.set(0, 0.085, -0.155);
  const cuff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.058, 0.2, 12),
    shell,
  );
  cuff.position.set(0, 0.23, 0.07);
  cuff.rotation.x = -0.18;
  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.115, 0.018, 0.03),
    accent,
  );
  buckle.position.set(0, 0.14, -0.03);
  const tongue = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.012, 0.2),
    accent,
  );
  tongue.position.set(0, 0.141, -0.05);
  const liner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.012, 12),
    accent,
  );
  liner.position.set(0, 0.332, 0.088);
  liner.rotation.x = -0.18;
  g.add(foot, toe, cuff, buckle, tongue, liner);
  // Crampon frame, straps and points.
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(0.125, 0.012, 0.33),
    steel,
  );
  frame.position.y = 0.03;
  g.add(frame);
  const strap = new THREE.Mesh(
    new THREE.BoxGeometry(0.118, 0.012, 0.02),
    accent,
  );
  strap.position.set(0, 0.137, -0.1);
  g.add(strap);
  const point = new THREE.ConeGeometry(0.008, 0.035, 5);
  for (const z of [-0.13, -0.05, 0.05, 0.13]) {
    for (const x of [-0.058, 0.058]) {
      const p = new THREE.Mesh(point, steel);
      p.rotation.x = Math.PI;
      p.position.set(x, 0.01, z);
      g.add(p);
    }
  }
  for (const x of [-0.03, 0.03]) {
    const front = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.06, 5), steel);
    front.rotation.x = -Math.PI / 2 - 0.25;
    front.position.set(x, 0.03, -0.195);
    g.add(front);
  }
  return g;
}

/** A classic ice axe, spike planted in the snow at the origin, head up. */
function buildIceAxe() {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({
    color: '#c3c8ce',
    metalness: 0.9,
    roughness: 0.25,
  });
  const shaftMat = new THREE.MeshStandardMaterial({
    color: '#17181a',
    roughness: 0.5,
  });
  const grip = new THREE.MeshStandardMaterial({
    color: POLE_YELLOW,
    roughness: 0.6,
  });
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.013, 0.012, 0.6, 10),
    shaftMat,
  );
  shaft.position.y = 0.3;
  const rubber = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0145, 0.0145, 0.16, 10),
    grip,
  );
  rubber.position.y = 0.16;
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.07, 6), steel);
  spike.rotation.x = Math.PI;
  spike.position.y = -0.03;
  // Head: pick forward (-z), curved a little down, adze back.
  const pick = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.03, 0.17), steel);
  pick.position.set(0, 0.6, -0.085);
  pick.rotation.x = 0.22;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.06, 4), steel);
  tip.rotation.x = -Math.PI / 2 + 0.5;
  tip.position.set(0, 0.578, -0.185);
  const adze = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.008, 0.07), steel);
  adze.position.set(0, 0.61, 0.045);
  adze.rotation.x = -0.25;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.034, 0.05), steel);
  head.position.set(0, 0.612, 0);
  g.add(shaft, rubber, spike, pick, tip, adze, head);
  return g;
}

/** An "ometto": the little cairn that marks the way, one per stage. */
export function buildCairn() {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({
    color: '#b9b6ae',
    roughness: 0.95,
    flatShading: true,
  });
  const sizes = [0.42, 0.34, 0.27, 0.2, 0.13];
  let y = 0;
  sizes.forEach((r, i) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), stone);
    rock.scale.y = 0.6;
    y += r * 0.5;
    rock.position.set(Math.sin(i * 2.3) * 0.04, y, Math.cos(i * 1.7) * 0.04);
    rock.rotation.y = i * 1.1;
    y += r * 0.45;
    rock.castShadow = true;
    g.add(rock);
  });
  return g;
}

export function buildGear() {
  const group = new THREE.Group();
  // Skis and poles tilt together with the slope under the skier.
  const kit = new THREE.Group();
  group.add(kit);
  const top = topsheet();
  const left = buildSki(top);
  const right = buildSki(top);
  left.position.x = -0.13;
  right.position.x = 0.13;
  const skis = new THREE.Group();
  skis.add(left, right);
  // A little artistic licence: the skis sit further ahead than under a real
  // skier's eyes, so the tips stay in frame while looking up the valley.
  skis.position.z = -1.3;
  // Standing in the track: one ski a little ahead.
  left.position.z = -0.08;
  right.position.z = 0.06;
  kit.add(skis);

  // Poles planted beside the shovels, hands just outside the frame.
  kit.add(
    buildPole(
      new THREE.Vector3(-0.44, 1.05, -0.3),
      new THREE.Vector3(-0.58, -0.05, -2.3),
    ),
    buildPole(
      new THREE.Vector3(0.44, 1.05, -0.3),
      new THREE.Vector3(0.57, -0.05, -2.15),
    ),
  );
  const touring = new THREE.Group();
  for (const child of [...kit.children]) touring.add(child);
  kit.add(touring);

  // The last metres below the pass: crampons on, ice axe in hand, one pole,
  // skis strapped to the pack (their tips show above, an artistic licence).
  const onFoot = new THREE.Group();
  const boots = new THREE.Group();
  const bootL = buildCramponBoot();
  const bootR = buildCramponBoot();
  bootL.position.set(-0.17, 0, -0.2);
  bootR.position.set(0.17, 0, 0.16);
  bootL.scale.setScalar(1.25);
  bootR.scale.setScalar(1.25);
  boots.add(bootL, bootR);
  // Like the ski tips, the boots sit further ahead than under real eyes.
  boots.position.z = -2.25;
  const axe = buildIceAxe();
  axe.position.set(0.62, 0, -2.3);
  axe.scale.setScalar(1.5);
  // Turned so the pick and the adze read in profile.
  axe.rotation.set(0.1, 1.15, -0.08);
  const footPole = new THREE.Group();
  footPole.add(
    buildPole(
      new THREE.Vector3(-0.44, 1.05, -0.3),
      new THREE.Vector3(-0.58, -0.05, -2.45),
    ),
  );
  onFoot.add(boots, axe, footPole);
  for (const sideX of [-1, 1]) {
    // Strapped to the pack and leaning forward over the head: only the
    // last centimetres of the tips reach into the top of the view.
    const carried = buildSki(top, false, true);
    carried.position.set(sideX * 0.36, 1.7, 0.12);
    carried.rotation.set(0.34, sideX * -0.1, 0);
    onFoot.add(carried);
  }
  onFoot.visible = false;
  // Not in the tilted kit: each piece is set on the real ground under it.
  group.add(onFoot);
  onFoot.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });

  kit.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  // The signpost stays at the start: the world places it, not the rig.
  const sign = buildSignpost();
  sign.group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  const anchor = new THREE.Vector3();

  return {
    group,
    clickable: sign.plates,
    signpost: sign.group,
    /** Anchor of a plate, in the space of `frame`. */
    anchor(id: PropId, frame: THREE.Object3D) {
      const plate = sign.plates.find((p) => p.userData.id === id);
      if (!plate) return anchor.set(0, 1.5, -3);
      plate.updateWorldMatrix(true, false);
      frame.updateWorldMatrix(true, false);
      anchor.set(0.45, 0.09, 0).applyMatrix4(plate.matrixWorld);
      return frame.worldToLocal(anchor);
    },
    /** Tilts skis and poles to the slope under them (radians, positive uphill). */
    setSlope(angle: number) {
      kit.rotation.x = angle;
    },
    /** Moves the signpost towards the centre on narrow screens. */
    setNarrow(narrow: boolean) {
      const x = narrow ? 0.75 : 1.7;
      const z = narrow ? -3.6 : -3.8;
      sign.group.position.set(x, 0, z);
      // Plates face the skier.
      sign.group.rotation.set(0, Math.atan2(-x, 0.6 - z), 0);
    },
    /** Turns the skis to follow the skin track (radians, rig space). */
    setHeading(angle: number) {
      skis.rotation.y = angle;
      boots.rotation.y = angle;
    },
    /**
     * Sets boots, ice axe and pole on the snow: `ground(x, z)` is the terrain
     * height at a point of the rig, relative to the rig itself.
     */
    placeOnFoot(ground: (x: number, z: number) => number) {
      for (const boot of [bootL, bootR]) {
        const z = boots.position.z + boot.position.z;
        boot.position.y = ground(boot.position.x, z);
        // Kicked into the slope: the sole tilts with it, but only so far.
        boot.rotation.x = THREE.MathUtils.clamp(
          Math.atan2(
            ground(boot.position.x, z - 0.25) -
              ground(boot.position.x, z + 0.25),
            0.5,
          ),
          -0.3,
          0.3,
        );
      }
      axe.position.y = ground(axe.position.x, axe.position.z) + 0.04;
      footPole.position.y = ground(-0.58, -2.45);
    },
    /** Skis on the feet, or crampons on and skis on the pack. */
    setOnFoot(value: boolean) {
      touring.visible = !value;
      onFoot.visible = value;
    },
  };
}

export type Gear = ReturnType<typeof buildGear>;
