// Each output channel is read directly from a trained neural decoder.
// The only image/audio target-generation formulas are in the offline training script.
const cache = new Map();
const baseURL = new URL("./assets/neural/", import.meta.url);
const lesson = {
  image: {
    title: "Make pixels with a neural network",
    prompt: "Mountains at dawn, sun left.",
    context: "Dunes at night, sun right.",
    cues: [
      ["mountains", "dunes"],
      ["dawn", "night"],
      ["left", "right"],
    ],
    presets: [
      "Dunes at night, sun right.",
      "Dunes at dawn, sun left.",
      "Mountains at night, sun left.",
    ],
    explain:
      "The model receives terrain, light, sun position and a variation number. Its last layer predicts every red, green and blue value in a 64 × 36 frame. Change the light while holding the seed to see what the learned weights do.",
    comparison:
      "Focus on the ridge shape, sky color and sun position. At partial conditioning, the network interpolates between cues that were binary during training.",
  },
  video: {
    title: "Make frames with a neural network",
    prompt: "Mountains at dawn. Balloon drifting.",
    context: "Dunes at night. Balloon rising.",
    cues: [
      ["mountains", "dunes"],
      ["dawn", "night"],
      ["drifting", "rising"],
    ],
    presets: [
      "Dunes at night. Balloon rising.",
      "Mountains at dawn. Balloon rising.",
      "Dunes at dawn. Balloon drifting.",
    ],
    explain:
      "The model receives terrain, light, motion, variation and time. It predicts every RGB value in each 64 × 36 frame. Both clips share the same clock and seed. Play the three-second pair to compare the balloon paths.",
    comparison:
      "Watch the balloon edges as you scrub. The compressed decoder can blur a small moving object. Its validation included seed values and mostly intermediate times that it did not train on.",
  },
  audio: {
    title: "Make sound samples with a neural network",
    prompt: "Flute, low, short.",
    context: "Bell, high, sustained.",
    cues: [
      ["flute", "bell"],
      ["low", "high"],
      ["short", "sustained"],
    ],
    presets: [
      "Bell, high, sustained.",
      "Flute, low, sustained.",
      "Bell, low, short.",
    ],
    explain:
      "The model receives tone, pitch, duration of the decay and a variation number. Its last layer predicts 9,600 individual sound amplitudes. Playback sends those numbers to the speaker at 8,000 samples per second.",
    comparison:
      "Keep pitch fixed and change the instrument to hear timbre. Now change the decay. A 50% condition blend asks the model to interpolate between categories it saw only at their endpoints.",
  },
};

function dense(input, matrix, bias, tanh = false) {
  const output = Float32Array.from(bias),
    width = output.length;
  for (let i = 0; i < input.length; i++) {
    const offset = i * width,
      value = input[i];
    for (let j = 0; j < width; j++) output[j] += value * matrix[offset + j];
  }
  if (tanh) for (let j = 0; j < width; j++) output[j] = Math.tanh(output[j]);
  return output;
}
export function neuralForward(v, weights) {
  const h1 = dense(v, weights.w1, weights.b1, true);
  const h2 = dense(h1, weights.w2, weights.b2, true);
  const coefficients = dense(h2, weights.w3, weights.b3);
  return dense(coefficients, weights.decoder, weights.mean);
}
export function unpackWeights(metadata, buffer) {
  if (
    metadata.format !== "i16le-linear-v1" ||
    buffer.byteLength !== 2 * metadata.params
  )
    throw new Error("Weight file size or format mismatch");
  const bytes = new DataView(buffer);
  const arrays = {};
  for (const [key, description] of Object.entries(metadata.arrays)) {
    const length = description.shape.reduce(
      (product, value) => product * value,
      1,
    );
    const values = new Float32Array(length);
    for (let j = 0; j < length; j++)
      values[j] =
        bytes.getInt16((description.offset + j) * 2, true) * description.scale;
    arrays[key] = values;
  }
  return arrays;
}
async function load(mode) {
  if (!cache.has(mode)) {
    cache.set(
      mode,
      (async () => {
        const [m, w] = await Promise.all([
          fetch(new URL(mode + ".json", baseURL)),
          fetch(new URL(mode + ".bin", baseURL)),
        ]);
        if (!m.ok || !w.ok) throw Error("Missing local model files");
        const meta = await m.json(),
          weights = unpackWeights(meta, await w.arrayBuffer());
        const probe = neuralForward(meta.probe.input, weights);
        if (
          !meta.probe.indices.every(
            (idx, i) => Math.abs(probe[idx] - meta.probe.values[i]) < 0.00005,
          )
        )
          throw Error("Model output failed its exported numerical check");
        return { meta, weights };
      })().catch((e) => {
        cache.delete(mode);
        throw e;
      }),
    );
  }
  return cache.get(mode);
}

function numericCondition(text, cues) {
  return cues.map((pair) => {
    let chosen = -1,
      latest = -1;
    pair.forEach((word, index) => {
      for (const match of text.matchAll(
        new RegExp("\\b" + word + "\\b", "gi"),
      )) {
        if (match.index >= latest) {
          latest = match.index;
          chosen = index === 1 ? 1 : -1;
        }
      }
    });
    return chosen;
  });
}
function variation(seed) {
  let n = Math.imul(seed ^ 0x9e3779b9, 0x21f0aaad);
  n = Math.imul(n ^ (n >>> 15), 0x735a2d97);
  return (((n ^ (n >>> 15)) >>> 0) / 4294967295) * 2 - 1;
}
function toCanvas(canvas, values, meta, isAudio) {
  const ctx = canvas.getContext("2d");
  if (!isAudio) {
    if (canvas.width !== meta.width || canvas.height !== meta.height) {
      canvas.width = meta.width;
      canvas.height = meta.height;
    }
    const frame = ctx.createImageData(meta.width, meta.height);
    for (let p = 0; p < meta.width * meta.height; p++) {
      for (let c = 0; c < 3; c++)
        frame.data[p * 4 + c] = 255 * values[p * 3 + c];
      frame.data[p * 4 + 3] = 255;
    }
    ctx.putImageData(frame, 0, 0);
    return;
  }
  const w = canvas.width,
    h = canvas.height;
  ctx.fillStyle = "#142938";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#36505a";
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
  ctx.strokeStyle = "#a7e6d1";
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 2) {
    const begin = Math.floor((x / w) * values.length),
      end = Math.min(values.length, Math.ceil(((x + 2) / w) * values.length));
    let low = 1,
      high = -1;
    for (let i = begin; i < end; i++) {
      low = Math.min(low, values[i]);
      high = Math.max(high, values[i]);
    }
    ctx.beginPath();
    ctx.moveTo(x, h * (0.5 - low * 0.8));
    ctx.lineTo(x, h * (0.5 - high * 0.8));
    ctx.stroke();
  }
}
function ownStyles() {
  const href = new URL("./neural-media.css", import.meta.url).href;
  if ([...document.querySelectorAll("link")].some((link) => link.href === href))
    return;
  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = href;
  document.head.append(style);
}
export function mountNeuralMedia(container, mode) {
  const data = lesson[mode];
  if (!data) throw TypeError("Unknown neural media model");
  ownStyles();
  const root = document.createElement("section");
  root.className = "nn-media";
  container.append(root);
  const state = {
    prompt: data.prompt,
    context: data.context,
    seed: 42,
    blend: 100,
    frame: 12,
  };
  let model = null,
    alive = true,
    raf = 0,
    playing = false,
    audio = null,
    source = null,
    active = null,
    ticket = 0,
    outputs = {};
  const $ = (s) => root.querySelector(s),
    text = (s, v) => {
      const el = $(s);
      if (el) el.textContent = v;
    };
  const noun = mode === "audio" ? "tone" : mode === "video" ? "clip" : "frame";
  const formatter = new Intl.NumberFormat("en-US");
  const trainingURL = new URL(
    "./training/train_neural_media.py",
    import.meta.url,
  ).href;
  function card(key) {
    return (
      "<figure><figcaption><b>" +
      key.toUpperCase() +
      "</b> " +
      (key === "a" ? "Shared prompt" : "Prompt + context") +
      '</figcaption><canvas width="384" height="216" data-output="' +
      key +
      '" role="img" aria-label="Generated ' +
      noun +
      " " +
      key.toUpperCase() +
      '"></canvas><div class="nn-cond" data-attrs="' +
      key +
      '"></div>' +
      (mode === "audio"
        ? '<button type="button" data-action="sound-' +
          key +
          '">Play ' +
          noun +
          " " +
          key.toUpperCase() +
          "</button>"
        : "") +
      "</figure>"
    );
  }
  root.innerHTML =
    "<header><h3>" +
    data.title +
    "</h3><p>" +
    data.explain +
    '</p></header><div data-status role="status">Loading the bundled learned weights…</div>' +
    '<div class="nn-body" hidden><div class="nn-pair">' +
    card("a") +
    card("b") +
    "</div>" +
    '<div class="nn-brief"><label>Shared prompt<textarea maxlength="512" data-edit="prompt"></textarea></label><label>Context added to B<textarea maxlength="512" data-edit="context"></textarea></label></div>' +
    '<div class="nn-presets">' +
    data.presets
      .map(
        (p, i) =>
          '<button type="button" data-preset="' + i + '">' + p + "</button>",
      )
      .join("") +
    "</div>" +
    '<p class="nn-instruction">The cue reader looks for ' +
    data.cues.map((p) => p.join(" or ")).join(", ") +
    ". The last matching word in each pair wins. Other words have no effect in this small model.</p>" +
    '<div class="nn-controls"><label>Shared seed <input type="number" value="42" min="1" max="99999" data-edit="seed"></label><label>Context blend <input type="range" value="100" min="0" max="100" data-edit="blend"><output data-blend>100%</output></label>' +
    (mode === "video"
      ? '<button type="button" data-action="video">Play both clips</button><label>Frame <input type="range" value="12" min="0" max="35" data-edit="frame"><output data-frame></output></label>'
      : "") +
    "</div>" +
    "<p>" +
    data.comparison +
    '</p><p class="nn-delta" data-delta></p>' +
    "<details><summary>Inspect training, error and weights</summary><p>Training used paired, synthetic examples made especially for this experiment. A numerical text cue and a seeded variation value pass through two learned layers. A final learned projection expands a compact set of coefficients into the output. The same operations at inference produce every pixel or sound sample.</p>" +
    "<p data-metrics></p><p>RMSE is the square root of mean squared error, measured per output value. Smaller is closer to the synthetic target. The mean-output baseline always returns the average training example. These scores describe this small scene or tone family. A foundation model learns from much broader data.</p>" +
    '<p data-vector></p><div class="nn-files"><a href="' +
    new URL(mode + ".bin", baseURL).href +
    '" download>Download weights</a><a href="' +
    new URL(mode + ".json", baseURL).href +
    '" download>Model measurements</a><a href="' +
    trainingURL +
    '" download>Training code and data recipe</a></div></details></div>';
  $('[data-edit="prompt"]').value = state.prompt;
  $('[data-edit="context"]').value = state.context;
  function infer() {
    if (!model) return;
    const { weights, meta } = model;
    const rawA = numericCondition(state.prompt, data.cues),
      rawB = numericCondition(state.prompt + " " + state.context, data.cues);
    const inA = [...rawA, variation(state.seed)],
      inB = [
        ...rawA.map((a, i) => a + ((rawB[i] - a) * state.blend) / 100),
        inA[3],
      ];
    if (mode === "video") {
      inA.push((state.frame / 35) * 2 - 1);
      inB.push(inA[4]);
    }
    outputs = {
      a: neuralForward(inA, weights),
      b: neuralForward(inB, weights),
    };
    let difference = 0;
    for (let i = 0; i < outputs.a.length; i++)
      difference += (outputs.a[i] - outputs.b[i]) ** 2;
    const rms = Math.sqrt(difference / outputs.a.length);
    for (const [key, raw] of [
      ["a", rawA],
      ["b", rawB],
    ]) {
      const input = key === "a" ? inA : inB;
      const description = data.cues
        .map((pair, i) =>
          Math.abs(input[i]) === 1
            ? pair[input[i] > 0 ? 1 : 0]
            : pair.join(" ↔ "),
        )
        .join(" · ");
      text('[data-attrs="' + key + '"]', description);
      const canvas = $('[data-output="' + key + '"]');
      canvas.setAttribute(
        "aria-label",
        "Network " + noun + " " + key.toUpperCase() + ", " + description,
      );
      toCanvas(canvas, outputs[key], meta, mode === "audio");
    }
    text(
      "[data-delta]",
      "Measured A/B difference · " +
        rms.toFixed(4) +
        " RMS across " +
        formatter.format(outputs.a.length) +
        (mode === "audio" ? " amplitudes." : " color values."),
    );
    text(
      "[data-vector]",
      "Input vector A [" +
        inA.map((v) => v.toFixed(2)).join(", ") +
        "]. Input vector B [" +
        inB.map((v) => v.toFixed(2)).join(", ") +
        "]. The first three numbers encode prompt cues. The fourth carries seeded variation." +
        (mode === "video" ? " The fifth indicates frame time." : ""),
    );
    text("[data-blend]", state.blend + "%");
    text("[data-frame]", state.frame + 1 + " / 36");
  }
  function stop() {
    ticket++;
    playing = false;
    active = null;
    cancelAnimationFrame(raf);
    raf = 0;
    if (source) {
      source.onended = null;
      try {
        source.stop();
      } catch {}
      source.disconnect();
      source = null;
    }
    text('[data-action="video"]', "Play both clips");
    for (const k of ["a", "b"])
      text(
        '[data-action="sound-' + k + '"]',
        "Play " + noun + " " + k.toUpperCase(),
      );
  }
  async function playSound(key) {
    if (active === key) {
      stop();
      return;
    }
    stop();
    const current = ticket;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) throw Error();
      audio ??= new Audio();
      if (audio.state === "suspended") await audio.resume();
      if (!alive || ticket !== current) return;
      const buffer = audio.createBuffer(
        1,
        outputs[key].length,
        model.meta.sampleRate,
      );
      buffer.copyToChannel(outputs[key], 0);
      source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      source.onended = stop;
      active = key;
      source.start();
      text(
        '[data-action="sound-' + key + '"]',
        "Stop " + noun + " " + key.toUpperCase(),
      );
    } catch {
      text(
        "[data-status]",
        "Audio playback is unavailable in this browser. The generated samples are shown above.",
      );
    }
  }
  function playVideo() {
    if (playing) {
      stop();
      return;
    }
    if (state.frame === 35) state.frame = 0;
    const start = performance.now() - (state.frame * 1000) / 12;
    playing = true;
    text('[data-action="video"]', "Pause both clips");
    function tick(now) {
      if (!alive || !playing) return;
      const frame = Math.min(35, Math.floor(((now - start) * 12) / 1000));
      if (frame !== state.frame) {
        state.frame = frame;
        $('[data-edit="frame"]').value = frame;
        infer();
      }
      if (now - start >= 3000) {
        stop();
        return;
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
  }
  function click(e) {
    const button = e.target.closest("button");
    if (!button) return;
    const action = button.dataset.action;
    if (action === "retry") {
      open();
      return;
    }
    if (!model) return;
    if (action === "video") {
      playVideo();
      return;
    }
    if (action?.startsWith("sound-")) {
      playSound(action.slice(-1));
      return;
    }
    if (button.hasAttribute("data-preset")) {
      stop();
      state.context = data.presets[Number(button.dataset.preset)];
      $('[data-edit="context"]').value = state.context;
      infer();
    }
  }
  function input(e) {
    const key = e.target.dataset.edit;
    if (!key || !model) return;
    if (key === "seed" && (!e.target.value || !e.target.validity.valid)) return;
    stop();
    state[key] = ["prompt", "context"].includes(key)
      ? e.target.value
      : Number(e.target.value);
    infer();
  }
  function blur(e) {
    if (e.target.dataset.edit === "seed") e.target.value = state.seed;
  }
  async function open() {
    text("[data-status]", "Loading the bundled learned weights…");
    try {
      model = await load(mode);
      if (!alive) return;
      const m = model.meta,
        reduction = (1 - m.holdout / m.baseline) * 100;
      text(
        "[data-metrics]",
        formatter.format(m.params) +
          " parameters · " +
          formatter.format(m.training) +
          " training " +
          (mode === "video" ? "frames" : "examples") +
          " · " +
          formatter.format(m.heldout) +
          " held-out " +
          (mode === "video" ? "frames" : "examples") +
          ". Held-out RMSE is " +
          m.holdout.toFixed(5) +
          " versus " +
          m.baseline.toFixed(5) +
          " for the baseline, a " +
          reduction.toFixed(1) +
          "% reduction. Training RMSE is " +
          m.trainError.toFixed(5) +
          ". All errors use the exported 16-bit weights.",
      );
      text(
        "[data-status]",
        "Bundled neural model · " +
          formatter.format(m.params) +
          " learned parameters · running on this device",
      );
      $(".nn-body").hidden = false;
      infer();
    } catch {
      if (alive)
        $("[data-status]").innerHTML =
          'The bundled model could not be loaded or verified. <button type="button" data-action="retry">Retry model load</button>';
    }
  }
  root.addEventListener("click", click);
  root.addEventListener("input", input);
  root.addEventListener("focusout", blur);
  open();
  return () => {
    alive = false;
    stop();
    root.removeEventListener("click", click);
    root.removeEventListener("input", input);
    root.removeEventListener("focusout", blur);
    if (audio && audio.state !== "closed") audio.close().catch(() => {});
    root.remove();
  };
}
