// Deterministic teaching decoders for sampled model features.
import { sampleDegree } from "./media-model.js";
export const FRAME_RATE = 12;
export const DURATION = 4;
export const SAMPLE_RATE = 16000;
const TAU = 2 * Math.PI;
const W = 480,
  H = 270;

export function seeded(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function compactContext(a, b) {
  return Object.keys(b)
    .filter((k) => a[k] !== b[k])
    .map((k) => (k === "bpm" ? b[k] + " BPM" : b[k]))
    .join(", ");
}
export function pieces(text) {
  return text.match(/[\p{L}\p{M}]+|\p{N}+|[^\s\p{L}\p{M}\p{N}]/gu) || [];
}
const colors = {
  day: [
    "#89c9d4",
    "#e7ecd6",
    "#eecf9a",
    "#f9ebbc",
    "#b1c3ab",
    "#769d94",
    "#477b7b",
    "#215868",
    "#123d48",
    "#759e9f",
    "#d3e2c1",
  ],
  sunset: [
    "#777fb0",
    "#edb4a6",
    "#f7ce9f",
    "#fff0bd",
    "#c99b9b",
    "#a27689",
    "#825d7b",
    "#574b69",
    "#30384f",
    "#b08388",
    "#f4c8a5",
  ],
  night: [
    "#132340",
    "#405684",
    "#7689a0",
    "#eaf0df",
    "#596b8b",
    "#4c597d",
    "#354e6b",
    "#253a55",
    "#142b40",
    "#405b74",
    "#9baec2",
  ],
};
function polygon(ctx, pts, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}
function circle(ctx, x, y, radius, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}
function line(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
function pine(ctx, x, y, s, palette) {
  ctx.fillStyle = palette[8];
  ctx.fillRect(x - s * 0.045, y - s * 0.25, s * 0.09, s * 0.25);
  for (let i = 0; i < 3; i++) {
    const half = s * (0.12 + i * 0.047),
      top = y - s + i * s * 0.2;
    polygon(
      ctx,
      [
        [x, top],
        [x + half, top + s * 0.43],
        [x - half, top + s * 0.43],
      ],
      palette[8],
    );
  }
}
function balloon(ctx, x, y, s, terrain) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 19);
  ctx.bezierCurveTo(-3, 13, -15, 7, -15, -6);
  ctx.bezierCurveTo(-15, -25, 15, -25, 15, -6);
  ctx.bezierCurveTo(15, 7, 3, 13, 0, 19);
  ctx.closePath();
  ctx.fillStyle = "#e57658";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(0, -3, 7, 23, 0, 0, TAU);
  ctx.fillStyle = "#ffcf8a";
  ctx.fill();
  ctx.restore();
  line(ctx, -4, 15, -2, 22, terrain);
  line(ctx, 4, 15, 2, 22, terrain);
  polygon(
    ctx,
    [
      [-3, 21],
      [3, 21],
      [2, 25],
      [-2, 25],
    ],
    terrain,
  );
  ctx.restore();
}

export function movement(spec, frame, stability, seed) {
  const t = frame / (FRAME_RATE * DURATION - 1);
  const { camera, motion } = spec.features;
  const interval = t < 0.5 ? 0 : 1,
    frac = t * 2 - interval;
  const lerp = (a, b) => a + (b - a) * frac;
  const cx = lerp(camera[interval], camera[interval + 1]);
  const trackX = lerp(motion[interval * 2], motion[interval * 2 + 2]);
  const trackY = lerp(motion[interval * 2 + 1], motion[interval * 2 + 3]);
  const random = seeded(seed + frame * 7177);
  const jitter = (100 - stability) / 100;
  return {
    offset: cx,
    dx: trackX + (random() - 0.5) * jitter * 48,
    dy: trackY + (random() - 0.5) * jitter * 32,
  };
}

export function drawScene(canvas, spec, seed, frame = 0, stability = 100) {
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  const p = colors[spec.light],
    visual = seeded(seed);
  const move = spec.camera
    ? movement(spec, frame, stability, seed)
    : { offset: 0, dx: 0, dy: 0 };
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.75);
  sky.addColorStop(
    0,
    "rgb(" +
      spec.features.light
        .map((v) => Math.min(255, Math.max(0, Math.round(v))))
        .join(",") +
      ")",
  );
  sky.addColorStop(0.72, p[1]);
  sky.addColorStop(1, p[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  const sunX = 305 + visual() * 100 + move.offset * 0.05,
    sunY = 38 + visual() * 26,
    sunR = 19 + visual() * 14;
  if (spec.light === "night") {
    const stars = seeded(seed + 101);
    for (let i = 0; i < 65; i++)
      circle(ctx, stars() * W, stars() * 125, 0.25 + stars() * 0.8, "#dbe5e3");
  }
  const glow = ctx.createRadialGradient(
    sunX,
    sunY,
    sunR * 0.6,
    sunX,
    sunY,
    sunR * 2.5,
  );
  glow.addColorStop(0, p[3] + "80");
  glow.addColorStop(1, p[3] + "00");
  circle(ctx, sunX, sunY, sunR * 2.5, glow);
  circle(ctx, sunX, sunY, sunR, p[3]);
  // Each layer gets an independent seed, so changing a subject preserves the camera and landscape.
  const dunes = spec.terrain === "dunes";
  for (let layer = 0; layer < 4; layer++) {
    const random = seeded(seed + layer * 1831);
    const offset = move.offset * (0.16 + layer * 0.16),
      floor = 126 + layer * 20,
      amp = spec.features.terrain[0] + layer * 2;
    const phase = random() * TAU,
      step = dunes ? 6 : 13,
      pts = [];
    for (let x = -125; x <= W + 140; x += step) {
      let y =
        floor +
        amp * Math.sin(x * (spec.features.terrain[1] + layer * 0.001) + phase) +
        amp * 0.34 * Math.sin(x * 0.034 + phase);
      if (!dunes) y += (random() - 0.5) * 10;
      pts.push([x + offset, y]);
    }
    polygon(ctx, [[pts[0][0], H], ...pts, [pts.at(-1)[0], H]], p[4 + layer]);
    if (!dunes) {
      for (let i = 1; i < pts.length - 2; i++) {
        const prev = pts[i - 1],
          peak = pts[i],
          next = pts[i + 1];
        if (peak[1] < prev[1] && peak[1] < next[1]) {
          polygon(
            ctx,
            [peak, [peak[0] + (12 + layer * 1.5), peak[1] + 25], next],
            p[8] + "27",
          );
          if (layer < 2)
            polygon(
              ctx,
              [
                peak,
                [(prev[0] + peak[0]) / 2, (prev[1] + peak[1]) / 2],
                [peak[0] + 4, peak[1] + 6],
                [peak[0] + 7, peak[1] + 5],
              ],
              p[3] + "a5",
            );
        }
      }
    }
  }
  // A quiet inlet reflects the sky between the two banks.
  const shore = 201;
  polygon(
    ctx,
    [
      [0, shore + 6],
      [90, shore],
      [180, shore + 2],
      [290, shore - 4],
      [371, shore - 1],
      [W, shore - 6],
      [W, H],
      [0, H],
    ],
    p[9],
  );
  const gleam = seeded(seed + 37);
  for (let i = 0; i < 93; i++) {
    const y = shineY(gleam),
      x = gleam() * W + move.offset * 0.14;
    line(
      ctx,
      x,
      y,
      x + 1 + gleam() * 22,
      y,
      p[10] + (x > sunX - 40 && x < sunX + 45 ? "c5" : "70"),
      0.55,
    );
  }
  function shineY(rand) {
    return shore + 6 + rand() * 60;
  }
  const edge = move.offset * 0.77;
  polygon(
    ctx,
    [
      [-60, 203],
      [25 + edge, 211],
      [92 + edge, 217],
      [138 + edge, 216],
      [218 + edge, 226],
      [281 + edge, 229],
      [172 + edge, 233],
      [-60, 234],
    ],
    p[8],
  );
  polygon(
    ctx,
    [
      [W + 60, 230],
      [431 + edge, 234],
      [376 + edge, 242],
      [340 + edge, 252],
      [272 + edge, 259],
      [240 + edge, 270],
      [W + 60, H],
    ],
    p[8],
  );
  const mainX = 134 + visual() * 50 + edge;
  if (spec.subject === "cabin") {
    ctx.save();
    ctx.translate(mainX, 217);
    ctx.scale(spec.features.subject[0], spec.features.subject[0]);
    ctx.translate(-mainX, -217);
    ctx.fillStyle = "#c57e4d";
    ctx.fillRect(mainX, 204, 27, 13);
    polygon(
      ctx,
      [
        [mainX - 4, 205],
        [mainX + 10, 191],
        [mainX + 30, 204],
      ],
      p[8],
    );
    ctx.fillStyle = "#ffcf78";
    ctx.fillRect(mainX + 3, 208, 6, 5);
    ctx.fillRect(mainX + 16, 208, 5, 5);
    ctx.fillStyle = p[8];
    ctx.fillRect(mainX + 19, 193, 3, 7);
    ctx.restore();
  }
  if (spec.subject === "pines") {
    const random = seeded(seed + 719);
    for (let i = 0; i < 13; i++) {
      const x = 24 + random() * 169;
      pine(
        ctx,
        x + edge,
        212 + x * 0.066,
        (12 + random() * 30) * spec.features.subject[0],
        p,
      );
    }
  }
  if (spec.subject === "balloon")
    balloon(
      ctx,
      mainX + 23 + move.dx,
      75 + move.dy,
      spec.features.subject[0],
      p[8],
    );
  ctx.restore();
}

export function makeNoise(seed) {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 135;
  const ctx = canvas.getContext("2d"),
    data = ctx.createImageData(canvas.width, canvas.height),
    next = seeded(seed);
  for (let i = 0; i < data.data.length; i += 4) {
    const sample = Math.round(255 * next());
    data.data[i] = sample;
    data.data[i + 1] = sample;
    data.data[i + 2] = sample;
    data.data[i + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}
export function showImage(canvas, base, target, noise, step, strength) {
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.drawImage(base, 0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = strength / 100;
  ctx.drawImage(target, 0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = Math.pow(0.74, step);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(noise, 0, 0, canvas.width, canvas.height);
  ctx.restore();
}

export function synthesize(spec, seed, bits) {
  const beat = 60 / spec.bpm;
  const random = seeded(seed),
    root = spec.voice === "bass" ? 43 : 67;
  const intervals = spec.features.scale;
  const [a2, a3, f2, f3, decay] = spec.features.voice;
  let previous = 0;
  const names = [
    "C",
    "C♯",
    "D",
    "E♭",
    "E",
    "F",
    "F♯",
    "G",
    "A♭",
    "A",
    "B♭",
    "B",
  ];
  const notes = Array.from({ length: Math.ceil(DURATION / beat) }, (_, i) => {
    const degree = i === 0 ? 0 : sampleDegree(previous, random);
    previous = degree;
    const midi = root + intervals[degree];
    return {
      start: i * beat,
      frequency: 440 * 2 ** ((midi - 69) / 12),
      name: names[midi % 12] + (Math.floor(midi / 12) - 1),
      midi,
    };
  });
  const signal = new Float32Array(SAMPLE_RATE * DURATION);
  const max = 2 ** (bits - 1);
  let loss = 0;
  for (let i = 0; i < signal.length; i++) {
    const time = i / SAMPLE_RATE,
      n = Math.min(notes.length - 1, Math.floor(time / beat)),
      note = notes[n],
      t = time - note.start;
    const phase = TAU * t * note.frequency;
    const envelope =
      Math.min(1, t / 0.012) *
      Math.min(1, Math.max(0, beat - t) / 0.065) *
      Math.min(1, (DURATION - time) / 0.06);
    const value =
      (Math.sin(phase) +
        a2 * Math.sin(phase * f2) +
        a3 * Math.sin(phase * f3)) *
      Math.exp(-t * decay);
    const clean = value * envelope * 0.46;
    const quantized =
      Math.max(-max, Math.min(max - 1, Math.round(clean * max))) / max;
    signal[i] = quantized;
    loss += (quantized - clean) ** 2;
  }
  return { signal, notes, rmse: Math.sqrt(loss / signal.length) };
}
export function drawWave(canvas, take, accent, view = "wave", position = -1) {
  const ctx = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height,
    pad = 24;
  ctx.fillStyle = "#122733";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#2b424a";
  ctx.lineWidth = 1;
  for (let i = 1; i < 8; i++)
    line(ctx, (w * i) / 8, 0, (w * i) / 8, h, "#29424d");
  for (let i = 1; i < 5; i++)
    line(ctx, 0, (h * i) / 5, w, (h * i) / 5, "#243944");
  if (view === "notes") {
    const low = Math.min(...take.notes.map((n) => n.midi)),
      high = Math.max(...take.notes.map((n) => n.midi));
    take.notes.forEach((n, i) => {
      const x = pad + (n.start / DURATION) * (w - 2 * pad);
      const end =
        pad +
        ((take.notes[i + 1]?.start ?? DURATION) / DURATION) * (w - 2 * pad);
      const y =
        h * 0.73 - ((n.midi - low) / Math.max(8, high - low)) * h * 0.47;
      ctx.fillStyle = accent;
      ctx.fillRect(x, y, end - x - 2, 8);
      if (end - x > 30) {
        ctx.fillStyle = "#dce8eb";
        ctx.font = "13px ui-monospace, monospace";
        ctx.fillText(n.name, x, y - 7);
      }
    });
  } else {
    const span = w - 2 * pad;
    for (let x = 0; x < span; x += 3) {
      let peak = 0;
      const begin = Math.floor((x / span) * take.signal.length),
        end = Math.min(
          take.signal.length,
          Math.ceil(((x + 3) / span) * take.signal.length),
        );
      for (let i = begin; i < end; i++)
        peak = Math.max(peak, Math.abs(take.signal[i]));
      const size = Math.max(1, peak * h * 0.78);
      line(ctx, pad + x, h * 0.5 - size, pad + x, h * 0.5 + size, accent, 1.8);
    }
  }
  if (position >= 0)
    line(
      ctx,
      pad + ((w - 2 * pad) * position) / DURATION,
      0,
      pad + ((w - 2 * pad) * position) / DURATION,
      h,
      "#ffffff",
      1.6,
    );
}
