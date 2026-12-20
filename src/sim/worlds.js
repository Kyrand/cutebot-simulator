// World definitions: surfaces, printed track mats and the objects on them.
// The bot always drives on the plane y = 0.

function catmullRomClosed(pts, segments = 24) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < segments; j++) {
      const t = j / segments, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  return out;
}

// Draw a closed loop track. ctx is in metres (mat-local, origin at mat centre, z down).
function drawLoop(ctx, pts, lineWidth) {
  const curve = catmullRomClosed(pts);
  ctx.beginPath();
  curve.forEach(([x, z], i) => i ? ctx.lineTo(x, z) : ctx.moveTo(x, z));
  ctx.closePath();
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#111';
  ctx.stroke();
}

function matPaper(ctx, w, d) {
  ctx.fillStyle = '#f7f6f1';
  ctx.fillRect(-w / 2, -d / 2, w, d);
  // faint print grid and border so the mat reads as paper
  ctx.strokeStyle = 'rgba(0,0,0,0.06)';
  ctx.lineWidth = 0.001;
  for (let x = -w / 2; x <= w / 2; x += 0.1) { ctx.beginPath(); ctx.moveTo(x, -d / 2); ctx.lineTo(x, d / 2); ctx.stroke(); }
  for (let z = -d / 2; z <= d / 2; z += 0.1) { ctx.beginPath(); ctx.moveTo(-w / 2, z); ctx.lineTo(w / 2, z); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 0.003;
  ctx.strokeRect(-w / 2 + 0.01, -d / 2 + 0.01, w - 0.02, d - 0.02);
}

const DESK_TRACK = [[-0.40, -0.22], [0, -0.25], [0.40, -0.22], [0.47, 0], [0.40, 0.22], [0.16, 0.26], [0, 0.13], [-0.16, 0.26], [-0.40, 0.22], [-0.47, 0]];
const FLOOR_TRACK = [[-0.55, -0.3], [0.2, -0.38], [0.6, -0.25], [0.62, 0.1], [0.3, 0.38], [-0.2, 0.3], [-0.6, 0.35], [-0.72, 0.0]];

export const WORLDS = [
  {
    id: 'desk',
    name: 'Desk with line-tracking map',
    blurb: 'A wooden desk with the printed line map from the kit, a cardboard tunnel over the lower straight, a desk lamp, a mug, a box and a ping-pong ball. The desk has real edges.',
    surface: { kind: 'desk', w: 1.6, d: 1.0, edges: true, floorY: -0.74, walls: false },
    mat: { x: 0, z: 0, w: 1.2, d: 0.8, pxPerM: 1000, draw(ctx, w, d) { matPaper(ctx, w, d); drawLoop(ctx, DESK_TRACK, 0.022); } },
    nightDefault: false,
    objects: [
      { id: 'tunnel', type: 'tunnel', x: 0.0, z: -0.248, yaw: Math.PI / 2, w: 0.17, h: 0.13, d: 0.24, wallT: 0.012, movable: true, label: 'Cardboard tunnel' },
      { id: 'box', type: 'box', x: 0.62, z: 0.28, yaw: 0.3, w: 0.12, h: 0.09, d: 0.10, color: '#b98a53', movable: true, mass: 0.12, label: 'Cardboard box' },
      { id: 'mug', type: 'cylinder', x: -0.68, z: -0.32, r: 0.042, h: 0.095, color: '#2f6f8f', movable: true, mass: 0.35, label: 'Mug' },
      { id: 'ball', type: 'ball', x: 0.2, z: 0.02, r: 0.02, color: '#ff8a1f', movable: true, label: 'Ping-pong ball' },
      { id: 'lamp', type: 'lamp', x: 0.66, z: -0.36, r: 0.08, h: 0.42, on: true, movable: true, label: 'Desk lamp' },
    ],
    spawns: {
      default: { x: -0.30, z: -0.233, heading: -Math.PI / 2 },
      track: { x: -0.30, z: -0.233, heading: -Math.PI / 2 },
      edge: { x: 0.55, z: -0.05, heading: -Math.PI / 2 },
      centre: { x: 0, z: 0, heading: Math.PI / 2 },
      tunnel: { x: -0.28, z: -0.248, heading: -Math.PI / 2 },
    },
  },
  {
    id: 'floor',
    name: 'Floor arena',
    blurb: 'A 3 m square patch of floor fenced by low walls, with boxes, a bin, a tunnel, a floor lamp and a taped-down track. Nothing to fall off, lots to bump into.',
    surface: { kind: 'floor', w: 3.0, d: 3.0, edges: false, floorY: 0, walls: true },
    mat: { x: 0.1, z: 0.25, w: 1.7, d: 1.1, pxPerM: 700, draw(ctx, w, d) { matPaper(ctx, w, d); drawLoop(ctx, FLOOR_TRACK, 0.025); } },
    nightDefault: false,
    objects: [
      { id: 'box1', type: 'box', x: 0.0, z: -0.95, yaw: 0.2, w: 0.30, h: 0.22, d: 0.22, color: '#b98a53', movable: true, mass: 0.6, label: 'Box' },
      { id: 'box2', type: 'box', x: -1.05, z: -0.35, yaw: -0.5, w: 0.22, h: 0.18, d: 0.32, color: '#a87b4c', movable: true, mass: 0.5, label: 'Box' },
      { id: 'box3', type: 'box', x: 1.1, z: 0.9, yaw: 0.9, w: 0.26, h: 0.26, d: 0.26, color: '#c49a63', movable: true, mass: 0.6, label: 'Box' },
      { id: 'bin', type: 'cylinder', x: 1.0, z: -0.9, r: 0.13, h: 0.28, color: '#3a3f47', movable: true, mass: 1, label: 'Bin' },
      { id: 'ball', type: 'ball', x: -0.3, z: 1.1, r: 0.033, color: '#ff8a1f', movable: true, label: 'Ball' },
      { id: 'tunnel', type: 'tunnel', x: -1.0, z: 0.85, yaw: 0.0, w: 0.20, h: 0.15, d: 0.30, wallT: 0.012, movable: true, label: 'Cardboard tunnel' },
      { id: 'lamp', type: 'lamp', x: 1.25, z: -0.2, r: 0.12, h: 0.55, on: true, movable: true, label: 'Floor lamp' },
      { id: 'hand', type: 'box', x: 0.6, z: -0.55, yaw: 0, w: 0.09, h: 0.16, d: 0.025, color: '#e6b89c', movable: true, mass: 10, label: 'Your hand', hand: true },
    ],
    spawns: {
      default: { x: 0, z: 0, heading: 0 },
      track: { x: -0.2, z: -0.09, heading: -Math.PI / 2 },
      arena: { x: 0, z: 0.0, heading: 0 },
      follow: { x: 0, z: 0.1, heading: 0 },
      lamp: { x: -0.4, z: -0.2, heading: Math.PI / 2 },
      tunnel: { x: -1.0, z: 1.3, heading: 0 },
    },
  },
];

export function getWorld(id) { return WORLDS.find(w => w.id === id) || WORLDS[0]; }

// Rasterise the mat and give a sampler. Returns {canvas, isDark(x,z)}.
export function buildFloorMap(world) {
  const m = world.mat;
  if (!m) return { canvas: null, isDark: () => false };
  const W = Math.round(m.w * m.pxPerM), H = Math.round(m.d * m.pxPerM);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(m.pxPerM, m.pxPerM);
  m.draw(ctx, m.w, m.d);
  ctx.restore();
  const data = ctx.getImageData(0, 0, W, H).data;
  return {
    canvas,
    isDark(x, z) {
      const u = (x - m.x + m.w / 2) / m.w, v = (z - m.z + m.d / 2) / m.d;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
      const px = Math.floor(u * W), py = Math.floor(v * H);
      const i = (py * W + px) * 4;
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      return lum < 110;
    },
  };
}
