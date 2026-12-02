// Three small conditional generative models. Training estimates categorical conditionals,
// class means and diagonal variances from captioned observations. The audio model also
// estimates first-order transitions between scale degrees. No hosted services or weights.
const training = {
  terrain: [
    ["mountains", "mountains", [28, 0.013]],
    ["alpine", "mountains", [31, 0.014]],
    ["mountain", "mountains", [25, 0.012]],
    ["dunes", "dunes", [13, 0.01]],
    ["desert", "dunes", [12, 0.009]],
    ["dune", "dunes", [15, 0.011]],
  ],
  light: [
    ["day", "day", [133, 199, 212]],
    ["daylight", "day", [141, 206, 219]],
    ["noon", "day", [126, 193, 209]],
    ["sunset", "sunset", [124, 116, 165]],
    ["dusk", "sunset", [110, 105, 157]],
    ["golden hour", "sunset", [146, 124, 165]],
    ["night", "night", [19, 34, 60]],
    ["moonlit", "night", [24, 41, 70]],
    ["midnight", "night", [12, 25, 49]],
  ],
  subject: [
    ["open", "open", [0]],
    ["bare shore", "open", [0]],
    ["empty shore", "open", [0]],
    ["cabin", "cabin", [1.04]],
    ["hut", "cabin", [0.89]],
    ["cottage", "cabin", [1.13]],
    ["pines", "pines", [1.12]],
    ["forest", "pines", [1.04]],
    ["pine trees", "pines", [0.94]],
    ["balloon", "balloon", [1]],
    ["hot air balloon", "balloon", [1.14]],
    ["air balloon", "balloon", [0.94]],
  ],
  // Each row is a measured-style motion track at three equally spaced moments of the clip (pixels).
  motion: [
    ["hover", "hover", [0, 0, 0, 1, -1, 0]],
    ["hovering", "hover", [0, 1, 1, 0, 0, 1]],
    ["float", "hover", [1, 0, 2, -1, 2, 0]],
    ["drift left", "drift left", [65, 1, 0, 0, -69, -1]],
    ["move left", "drift left", [71, -1, 2, 0, -65, 2]],
    ["travel left", "drift left", [66, 0, -1, 2, -72, -1]],
    ["drift right", "drift right", [-70, 1, -1, 0, 68, 0]],
    ["move right", "drift right", [-63, 0, 2, -1, 70, 1]],
    ["travel right", "drift right", [-74, -1, -2, 1, 66, 0]],
    ["rise", "rise", [0, 34, 0, -2, 0, -35]],
    ["rising", "rise", [0, 29, 1, 0, 1, -30]],
    ["ascend", "rise", [1, 33, 0, 1, -1, -33]],
  ],
  camera: [
    ["locked", "locked", [0, 0, 0]],
    ["still camera", "locked", [0, 0, 0]],
    ["tripod", "locked", [0, 0, 0]],
    ["pan left", "pan left", [-46, 0, 46]],
    ["camera left", "pan left", [-43, 1, 45]],
    ["turn left", "pan left", [-48, -2, 43]],
    ["pan right", "pan right", [46, 0, -46]],
    ["camera right", "pan right", [43, -1, -45]],
    ["turn right", "pan right", [48, 2, -43]],
  ],
  // Relative strength of partials 2 and 3, their frequency ratios, and decay rate in 1/seconds.
  voice: [
    ["flute", "flute", [0.16, 0.035, 2, 3, 0.45]],
    ["woodwind", "flute", [0.12, 0.027, 2, 3, 0.33]],
    ["airy", "flute", [0.14, 0.04, 2, 3, 0.4]],
    ["bell", "bell", [0.45, 0.21, 2.71, 4.12, 5.1]],
    ["chime", "bell", [0.4, 0.19, 2.8, 4.06, 4.5]],
    ["metallic", "bell", [0.49, 0.24, 2.63, 4.18, 5.4]],
    ["bass", "bass", [0.37, 0.2, 2, 3, 2.1]],
    ["bassline", "bass", [0.42, 0.18, 2, 3, 1.8]],
    ["low bass", "bass", [0.34, 0.21, 2, 3, 2.2]],
  ],
  scale: [
    ["major", "major", [0, 2, 4, 7, 9]],
    ["major key", "major", [0, 2, 4, 7, 9]],
    ["major scale", "major", [0, 2, 4, 7, 9]],
    ["minor", "minor", [0, 2, 3, 7, 8]],
    ["minor key", "minor", [0, 2, 3, 7, 8]],
    ["minor scale", "minor", [0, 2, 3, 7, 8]],
  ],
};
const tunes = [
  [0, 1, 2, 3, 2, 1, 0, 2],
  [0, 2, 3, 4, 3, 2, 1, 0],
  [0, 3, 4, 2, 1, 2, 3, 0],
  [0, 2, 1, 0, 3, 2, 4, 3],
  [0, 1, 3, 2, 1, 4, 3, 0],
  [0, 4, 3, 2, 0, 1, 2, 0],
];
const fieldsByMode = {
  image: ["terrain", "light", "subject"],
  video: ["terrain", "light", "subject", "camera", "motion"],
  audio: ["voice", "scale"],
};
// The application supplies these default class choices when the caption gives no evidence.
const fallback = {
  terrain: "mountains",
  light: "day",
  subject: "open",
  camera: "locked",
  motion: "hover",
  voice: "flute",
  scale: "major",
};
function randomStream(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function seedFor(str) {
  let h = 2166136261;
  for (const char of str) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  return h;
}
function fit(rows) {
  const groups = new Map(),
    captions = new Map();
  for (const [caption, label, features] of rows) {
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(features);
    if (!captions.has(caption)) captions.set(caption, new Map());
    const counts = captions.get(caption);
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  const components = {};
  for (const [label, data] of groups) {
    const mean = data[0].map(
      (_, j) => data.reduce((s, x) => s + x[j], 0) / data.length,
    );
    const sd = mean.map((mu, j) =>
      Math.sqrt(data.reduce((s, x) => s + (x[j] - mu) ** 2, 0) / data.length),
    );
    components[label] = { mean, sd };
  }
  return { captions, components, labels: [...groups.keys()] };
}
const fitted = Object.fromEntries(
  Object.entries(training).map(([field, rows]) => [field, fit(rows)]),
);
const transitions = Array.from({ length: 5 }, () => Array(5).fill(0.15));
for (const tune of tunes)
  for (let i = 1; i < tune.length; i++) transitions[tune[i - 1]][tune[i]]++;
export function sampleDegree(previous, random) {
  return pick(transitions[previous], random);
}
function pick(weights, random) {
  let value = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) {
    value -= weights[i];
    if (value <= 0) return i;
  }
  return weights.length - 1;
}
function lastCaption(text, captions) {
  let match = null,
    bestEnd = -1;
  for (const caption of captions.keys()) {
    for (const m of text.matchAll(new RegExp("\\b" + caption + "\\b", "gi"))) {
      const end = m.index + m[0].length;
      if (
        end > bestEnd ||
        (end === bestEnd && caption.length > (match?.length || 0))
      ) {
        match = caption;
        bestEnd = end;
      }
    }
  }
  return match;
}
function normal(random) {
  return (
    Math.sqrt(-2 * Math.log(Math.max(Number.EPSILON, random()))) *
    Math.cos(2 * Math.PI * random())
  );
}
export function generate(
  mode,
  text,
  seed,
  model = fitted,
  observations = training,
) {
  const spec = {},
    features = {},
    trace = [];
  for (const field of fieldsByMode[mode]) {
    const { labels, captions, components } = model[field];
    const caption = lastCaption(text, captions),
      next = randomStream(seed + seedFor(field));
    let label =
      field === "subject" && mode === "video" ? "balloon" : fallback[field];
    let probs = null;
    if (caption) {
      // Additive smoothing leaves a small, measurable probability on alternatives.
      const counts = labels.map(
        (l) => (captions.get(caption).get(l) || 0) + 0.002,
      );
      const total = counts.reduce((a, b) => a + b, 0);
      probs = counts.map((v) => v / total);
      label = labels[pick(probs, next)];
    } else next(); // Pair the numerical noise across conditions, including defaults.
    const { mean, sd } = components[label];
    const values = mean.map((mu, i) => mu + sd[i] * normal(next));
    spec[field] = label;
    features[field] = values;
    trace.push({
      field,
      caption,
      label,
      labels,
      probs,
      mean,
      values,
      rows: observations[field].filter((row) => row[1] === label),
    });
  }
  if (mode === "audio") {
    spec.bpm = 112;
    for (const m of text.matchAll(/\b(\d{2,3})\s*bpm\b/gi))
      spec.bpm = Math.max(48, Math.min(180, Number(m[1])));
  }
  return { spec, features, trace };
}
export function describeTraining(mode, observations = training) {
  return {
    rows: fieldsByMode[mode].reduce((n, f) => n + observations[f].length, 0),
    tunes: mode === "audio" ? tunes.length : 0,
    samples: fieldsByMode[mode].flatMap((f) =>
      observations[f].map((r) => ({
        field: f,
        caption: r[0],
        class: r[1],
        values: r[2],
      })),
    ),
  };
}

// A lab owns its fitted state. New observations never change another learner or another lab.
export function createMediaModel(mode) {
  const observations = Object.fromEntries(
    fieldsByMode[mode].map((f) => [f, [...training[f]]]),
  );
  const model = Object.fromEntries(
    fieldsByMode[mode].map((f) => [f, fitted[f]]),
  );
  return {
    generate: (text, seed) => generate(mode, text, seed, model, observations),
    describe: () => describeTraining(mode, observations),
    teach(field, cue, exampleIndex) {
      const normalized = cue.trim().toLowerCase().replace(/\s+/g, " ");
      if (!Object.hasOwn(observations, field)) return false;
      const row = training[field][exampleIndex];
      if (!row || !/^[a-z][a-z0-9 ]{0,31}$/.test(normalized)) return false;
      observations[field].push([normalized, row[1], row[2]]);
      model[field] = fit(observations[field]);
      return normalized;
    },
    examples: (field) =>
      training[field].map(([caption, label, values]) => ({
        caption,
        label,
        values: [...values],
      })),
  };
}
