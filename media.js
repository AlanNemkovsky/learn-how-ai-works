import { mediaContent } from "./media-content.js";
import { createMediaModel } from "./media-model.js";
import {
  FRAME_RATE,
  DURATION,
  SAMPLE_RATE,
  compactContext,
  pieces,
  drawScene,
  makeNoise,
  showImage,
  synthesize,
  drawWave,
} from "./media-engine.js";

const MAX_FRAME = FRAME_RATE * DURATION - 1;
const names = { image: "image", video: "clip", audio: "take" };
const cueUnits = {
  terrain: "ridge amplitude (pixels), frequency",
  light: "sky color (red, green, blue)",
  subject: "subject scale",
  camera: "camera offset at start, middle and end (pixels)",
  motion: "subject x/y offsets at start, middle and end (pixels)",
  voice: "partial strengths, frequency ratios and decay rate",
  scale: "pitch intervals in semitones",
};
const stageNames = ["Compare", "Inspect", "Refine"];
const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const format = (v) => Number(v.toFixed(3)).toString();
function styleSheet() {
  const href = new URL("./media.css", import.meta.url).href;
  if (
    ![...document.querySelectorAll('link[rel="stylesheet"]')].some(
      (el) => el.href === href,
    )
  ) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    document.head.append(link);
  }
}
function scratch() {
  const c = document.createElement("canvas");
  c.width = 480;
  c.height = 270;
  return c;
}
function range(id, label, min, max, value, unit = "") {
  return (
    '<label class="ml-slider"><span>' +
    label +
    ' <output data-value="' +
    id +
    '">' +
    value +
    unit +
    '</output></span><input type="range" data-input="' +
    id +
    '" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    value +
    '"></label>'
  );
}
export function mountMedia(container, mode, options = {}) {
  const data = mediaContent[mode];
  if (!data) throw new TypeError("Unknown media lab");
  styleSheet();
  const root = document.createElement("section");
  root.className = "media-lab ml-" + mode;
  container.replaceChildren(root);
  const state = {
    stage: 0,
    base: data.brief,
    context: data.context,
    short: "",
    seed: 42,
    step: 24,
    strength: 100,
    frame: 17,
    stability: 100,
    bits: 16,
    view: "wave",
    answer: -1,
    completed: false,
  };
  const model = createMediaModel(mode);
  const focusField =
    mode === "image" ? "light" : mode === "video" ? "motion" : "voice";
  const teachExamples = model.examples(focusField);
  let training = model.describe(),
    teachMessage = "";

  let tkA,
    tkB,
    modelA,
    modelB,
    noise,
    noiseSeed,
    src,
    ac,
    raf = 0,
    videoPlaying = false,
    disposed = false,
    audioTicket = 0,
    activeTake = null,
    audioZero = 0,
    renderA = scratch(),
    renderB = scratch();
  const $ = (sel) => root.querySelector(sel);
  const safeText = (sel, value) => {
    const el = $(sel);
    if (el) el.textContent = value;
  };
  const unit = {
    step: " / 24",
    strength: "%",
    frame: " / " + MAX_FRAME,
    stability: "%",
    bits: " bits",
  };
  const subtitle = mode === "audio" ? "Listen to take " : "Play both clips";
  function card(key) {
    const c = key.toLowerCase();
    return (
      '<figure class="ml-output"><figcaption><span class="ml-index">' +
      key +
      '</span><b data-title="' +
      c +
      '"></b></figcaption><canvas width="480" height="270" data-canvas="' +
      c +
      '" role="img" aria-label="' +
      key +
      " " +
      names[mode] +
      '"></canvas><div class="ml-meta" data-meta="' +
      c +
      '"></div>' +
      (mode === "audio"
        ? '<button type="button" class="ml-audio-play" data-act="audio-' +
          c +
          '">' +
          subtitle +
          key +
          "</button>"
        : "") +
      "</figure>"
    );
  }
  root.innerHTML =
    '<div class="ml-heading"><div><h2>' +
    data.heading +
    "</h2><p>" +
    data.lead +
    "</p></div></div>" +
    '<nav class="ml-stages" aria-label="Experiment stages">' +
    stageNames
      .map(
        (s, i) =>
          '<button type="button" data-stage="' +
          i +
          '"><span>' +
          String(i + 1).padStart(2, "0") +
          "</span>" +
          s +
          "</button>",
      )
      .join("") +
    "</nav>" +
    '<div class="ml-instrument"><div class="ml-views">' +
    card("A") +
    card("B") +
    "</div>" +
    '<p class="ml-provenance" data-provenance></p><div class="ml-transport"><label>Shared seed <input type="number" data-input="seed" min="1" max="99999" value="42"></label><button type="button" data-act="seed">New seed</button>' +
    (mode === "video"
      ? '<button type="button" data-act="video">Play both clips</button><label class="ml-scrub">Frame <input type="range" min="0" max="' +
        MAX_FRAME +
        '" value="17" data-input="frame"><output data-value="frame"></output></label>'
      : "") +
    "</div>" +
    '<div class="ml-alert" role="status" data-alert></div></div><div data-panel></div>' +
    '<div class="ml-method"><details><summary>How this generator works</summary><p>' +
    data.scope +
    "</p><p>" +
    data.history +
    '</p><div class="ml-links">' +
    data.sources
      .map(
        ([n, url]) =>
          '<a href="' +
          url +
          '" target="_blank" rel="noopener noreferrer">' +
          n +
          "</a>",
      )
      .join("") +
    "</div></details></div>";
  ["a", "b"].forEach((k) => {
    $('[data-canvas="' + k + '"]').textContent =
      "The generated output is described in the caption below.";
  });
  function modelSpec(m) {
    return { ...m.spec, features: m.features };
  }
  function interpret() {
    const textA =
      state.stage === 2 ? state.base + " " + state.context : state.base;
    const textB =
      state.base + " " + (state.stage === 2 ? state.short : state.context);
    modelA = model.generate(textA, state.seed);
    modelB = model.generate(textB, state.seed);
    if (mode === "image") {
      drawScene(renderA, modelSpec(modelA), state.seed);
      drawScene(renderB, modelSpec(modelB), state.seed);
      if (noiseSeed !== state.seed) {
        noise = makeNoise(state.seed);
        noiseSeed = state.seed;
      }
    } else if (mode === "audio") {
      tkA = synthesize(modelSpec(modelA), state.seed, state.bits);
      tkB = synthesize(modelSpec(modelB), state.seed, state.bits);
    }
  }
  function meta(m, take) {
    const s = m.spec;
    if (mode === "audio")
      return [
        s.voice,
        s.scale,
        s.bpm + " BPM",
        take.notes.length + " notes",
      ].join(" · ");
    return [
      s.terrain,
      s.light,
      s.subject,
      ...(mode === "video" ? [s.camera, s.motion] : []),
    ].join(" · ");
  }
  function paint(pos = -1) {
    const a = $('[data-canvas="a"]'),
      b = $('[data-canvas="b"]');
    if (mode === "image") {
      showImage(a, renderA, renderA, noise, state.step, 100);
      showImage(b, renderA, renderB, noise, state.step, state.strength);
    } else if (mode === "video") {
      drawScene(a, modelSpec(modelA), state.seed, state.frame, state.stability);
      drawScene(b, modelSpec(modelB), state.seed, state.frame, state.stability);
      $('[data-input="frame"]').value = state.frame;
      safeText('[data-value="frame"]', state.frame + unit.frame);
    } else {
      drawWave(a, tkA, "#a2c8d1", state.view, activeTake === "a" ? pos : -1);
      drawWave(b, tkB, "#b4e7ab", state.view, activeTake === "b" ? pos : -1);
    }
  }
  function renderOutputs() {
    interpret();
    paint();
    safeText(
      "[data-provenance]",
      "Local trained generator · " +
        training.rows +
        " captioned feature observations" +
        (mode === "audio" ? " and six melodies" : "") +
        " · " +
        (mode === "audio" ? "synthesizer" : "graphics") +
        " decoder",
    );
    for (const [k, m, take] of [
      ["a", modelA, tkA],
      ["b", modelB, tkB],
    ]) {
      const title =
        state.stage === 2
          ? k === "a"
            ? "Full context"
            : "Short context"
          : k === "a"
            ? "Prompt alone"
            : "With context";
      safeText('[data-title="' + k + '"]', title);
      safeText('[data-meta="' + k + '"]', meta(m, take));
      $('[data-canvas="' + k + '"]').setAttribute(
        "aria-label",
        title + " generated " + names[mode] + ", " + meta(m, take),
      );
    }
    for (const key of Object.keys(unit))
      safeText('[data-value="' + key + '"]', state[key] + unit[key]);
    if (state.stage === 1) inspector();
    if (state.stage === 2) compareShort();
    safeText(
      '[data-count="base"]',
      pieces(state.base).length + " teaching tokens",
    );
    safeText(
      '[data-count="context"]',
      pieces(state.context).length + " teaching tokens",
    );
  }
  function inspector() {
    const el = $("[data-inspector]");
    if (!el) return;
    const focus = focusField;
    const trace = modelB.trace.find((t) => t.field === focus);
    const sample = trace.values.map(format).join(", ");
    el.innerHTML =
      "<h4>What the model actually sampled</h4><p>Training fits a mean and spread to each group of hand-authored, synthetic feature examples. Inference samples numeric features from the fitted distributions. The shared seed repeats those draws.</p>" +
      "<dl><div><dt>Training set</dt><dd>" +
      training.rows +
      " captioned observations" +
      (mode === "audio" ? " + six melodies" : "") +
      "</dd></div><div><dt>Selected " +
      focus +
      " cue</dt><dd>" +
      escapeHtml(trace.caption ?? "Unspecified · application default") +
      "</dd></div>" +
      "<div><dt>Sampled class</dt><dd>" +
      escapeHtml(trace.label) +
      "</dd></div><div><dt>Class probabilities</dt><dd>" +
      (trace.probs
        ? trace.labels
            .map((c, i) => c + " " + (100 * trace.probs[i]).toFixed(1) + "%")
            .join(" · ")
        : "Default class supplied before feature sampling") +
      "</dd></div>" +
      "<div><dt>Fitted mean</dt><dd>" +
      trace.mean.map(format).join(", ") +
      "</dd></div><div><dt>Sampled features</dt><dd>" +
      sample +
      "</dd></div></dl><p>Numbers in order: " +
      cueUnits[focus] +
      ". Class probabilities use cue counts from this tiny corpus plus 0.002 per class. They describe only this vocabulary.</p>" +
      "<details><summary>Inspect the " +
      focus +
      ' training examples</summary><div class="ml-table"><table><thead><tr><th>Cue</th><th>Label</th><th>Observed features</th></tr></thead><tbody>' +
      training.samples
        .filter((r) => r.field === focus)
        .map(
          (r) =>
            "<tr><td>" +
            escapeHtml(r.caption) +
            "</td><td>" +
            r.class +
            "</td><td>" +
            r.values.join(", ") +
            "</td></tr>",
        )
        .join("") +
      "</tbody></table></div></details>";
    const readout =
      mode === "image"
        ? "Remaining noise contribution: " +
          (100 * 0.74 ** state.step).toFixed(2) +
          "%."
        : mode === "video"
          ? "Frame " +
            state.frame +
            " begins at " +
            (state.frame / FRAME_RATE).toFixed(2) +
            " seconds. At full continuity the subject follows the sampled track exactly."
          : "Take B has " +
            tkB.notes.length +
            " note starts and " +
            tkB.signal.length.toLocaleString("en-US") +
            " samples. Rounding error (root mean square): " +
            tkB.rmse.toFixed(6) +
            " on a full-scale amplitude of 1.";
    safeText("[data-readout]", readout);
  }
  function compareShort() {
    const totalA = pieces(state.base + " " + state.context).length,
      totalB = pieces(state.base + " " + state.short).length;
    const diff = Object.keys(modelA.spec).filter(
      (k) => modelA.spec[k] !== modelB.spec[k],
    );
    safeText(
      "[data-comparison]",
      (diff.length
        ? "Changed settings: " + diff.join(", ") + "."
        : "The sampled settings and numerical features match exactly for this seed.") +
        " Input goes from " +
        totalA +
        " to " +
        totalB +
        " teaching tokens (" +
        (totalA >= totalB
          ? totalA - totalB + " saved"
          : totalB - totalA + " extra") +
        ").",
    );
  }
  function stop() {
    audioTicket++;
    videoPlaying = false;
    activeTake = null;
    cancelAnimationFrame(raf);
    raf = 0;
    if (src) {
      src.onended = null;
      try {
        src.stop();
      } catch {}
      src.disconnect();
      src = null;
    }
    if (!disposed) {
      safeText('[data-act="video"]', "Play both clips");
      safeText('[data-act="audio-a"]', "Listen to take A");
      safeText('[data-act="audio-b"]', "Listen to take B");
    }
  }
  function stagePanel() {
    const stage = state.stage,
      panel = $("[data-panel]");
    root
      .querySelectorAll("[data-stage]")
      .forEach((btn, i) =>
        i === stage
          ? btn.setAttribute("aria-current", "step")
          : btn.removeAttribute("aria-current"),
      );
    if (stage === 0) {
      panel.innerHTML =
        '<div class="ml-copy"><h3>Run a paired experiment</h3><p>' +
        data.analogy +
        '</p></div><div class="ml-editors"><label>The shared prompt <textarea data-input="base" maxlength="1600"></textarea><small data-count="base"></small></label><label>Context added to B <textarea data-input="context" maxlength="1600"></textarea><small data-count="context"></small></label></div>' +
        '<div class="ml-pills">' +
        data.presets
          .map(
            ([label], i) =>
              '<button type="button" data-preset="' +
              i +
              '">' +
              label +
              "</button>",
          )
          .join("") +
        '<button type="button" data-act="clear">Clear context</button></div>' +
        '<p class="ml-note">' +
        data.observed +
        "</p><details><summary>Supported words and token count</summary><p>" +
        data.vocabulary +
        " The teaching tokenizer counts runs of letters, runs of digits, and individual punctuation marks. Production tokenizers use model-specific rules.</p></details>" +
        '<button class="ml-next" type="button" data-stage-go="1">Inspect the process</button>';
      $('[data-input="base"]').value = state.base;
      $('[data-input="context"]').value = state.context;
    } else if (stage === 1) {
      let controls =
        mode === "image"
          ? range("step", "Refinement step", 0, 24, state.step) +
            range("strength", "Context strength", 0, 100, state.strength)
          : mode === "video"
            ? range("stability", "Balloon continuity", 0, 100, state.stability)
            : range("bits", "Sample precision", 3, 16, state.bits) +
              '<label class="ml-view">View <select data-input="view"><option value="wave">Waveform envelope</option><option value="notes">Note sequence</option></select></label>';
      panel.innerHTML =
        '<div class="ml-copy"><h3>' +
        data.inspectHeading +
        "</h3><p>" +
        data.inspect +
        '</p></div><div class="ml-controls">' +
        controls +
        '</div><p class="ml-readout" data-readout></p>' +
        "<p>" +
        data.arithmetic +
        '</p><div class="ml-inspector" data-inspector></div><details class="ml-teach"><summary>Teach the model a new cue</summary><p>Choose an observation to pair with a new phrase. Adding the example refits this lab’s distributions and tests the phrase in B. Pair the same phrase with a different observation to see two labels compete. These examples last for this visit.</p><div class="ml-teach-form"><label>Your cue <input type="text" data-cue maxlength="32" value="field recording"></label><label>Copy a training example <select data-example>' +
        teachExamples
          .map(
            (r, i) =>
              '<option value="' +
              i +
              '">' +
              r.caption +
              " · " +
              r.values.join(", ") +
              "</option>",
          )
          .join("") +
        '</select></label><button type="button" data-act="teach">Add training example</button></div><p role="status" data-taught></p></details><details><summary>Follow the full generation path</summary>' +
        data.pipeline
          .map(([h, p]) => "<h4>" + h + "</h4><p>" + p + "</p>")
          .join("") +
        '</details><button class="ml-next" type="button" data-stage-go="2">Refine the prompt</button>';
      if (mode === "audio") $('[data-input="view"]').value = state.view;
      $("[data-cue]").value =
        mode === "image"
          ? "amber field"
          : mode === "video"
            ? "windward"
            : "glass tone";
      $("[data-example]").selectedIndex =
        mode === "image" ? 3 : mode === "video" ? 6 : 3;
      safeText("[data-taught]", teachMessage);
    } else {
      panel.innerHTML =
        '<div class="ml-copy"><h3>Keep the signal, trim the brief</h3><p>' +
        data.compact +
        '</p></div><div class="ml-editors"><div class="ml-fixed"><b>Full context</b><p data-original></p></div><label>Your shorter context <textarea maxlength="1600" data-input="short" placeholder="Keep only the cues that matter."></textarea></label></div>' +
        '<div class="ml-pills"><button type="button" data-act="compact">Try a concise version</button></div><p class="ml-readout" data-comparison></p><p>' +
        data.practical +
        "</p>" +
        '<fieldset class="ml-check"><legend>' +
        data.question +
        "</legend>" +
        data.answers
          .map(
            (v, i) =>
              '<button type="button" data-answer="' +
              i +
              '" aria-pressed="' +
              (state.answer === i) +
              '">' +
              v +
              "</button>",
          )
          .join("") +
        '<p role="status" data-feedback></p></fieldset>';
      safeText("[data-original]", state.context || "(empty context)");
      $('[data-input="short"]').value = state.short;
      if (state.answer >= 0) feedback();
    }
    renderOutputs();
  }
  function feedback() {
    const correct = state.answer === data.correct;
    root
      .querySelectorAll("[data-answer]")
      .forEach((btn) =>
        btn.setAttribute(
          "aria-pressed",
          String(+btn.dataset.answer === state.answer),
        ),
      );
    safeText(
      "[data-feedback]",
      correct ? "Lab complete. " + data.why : "Try again. " + data.practical,
    );
    if (correct && !state.completed) {
      state.completed = true;
      options.onComplete?.(mode);
    }
  }
  function go(stage, scroll) {
    stop();
    state.stage = stage;
    if (stage === 2) {
      state.strength = 100;
      state.step = 24;
    }
    stagePanel();
    if (scroll) {
      const focus = $('[data-stage="' + stage + '"]');
      focus.focus({ preventScroll: true });
      focus.scrollIntoView({ block: "nearest" });
    }
  }
  async function playAudio(key) {
    if (activeTake === key) {
      stop();
      paint();
      return;
    }
    stop();
    const ticket = audioTicket;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) throw new Error("This browser cannot play generated audio.");
      ac ??= new Audio();
      if (ac.state === "suspended") await ac.resume();
      if (disposed || ticket !== audioTicket) return;
      const take = key === "a" ? tkA : tkB,
        buffer = ac.createBuffer(1, take.signal.length, SAMPLE_RATE);
      buffer.copyToChannel(take.signal, 0);
      src = ac.createBufferSource();
      src.buffer = buffer;
      src.connect(ac.destination);
      src.onended = () => {
        stop();
        paint();
      };
      activeTake = key;
      audioZero = ac.currentTime;
      src.start();
      safeText(
        '[data-act="audio-' + key + '"]',
        "Stop take " + key.toUpperCase(),
      );
      let previous = -1;
      function tick() {
        if (!src || disposed) return;
        const t = ac.currentTime - audioZero;
        if (Math.floor(t * 12) !== previous) {
          paint(t);
          previous = Math.floor(t * 12);
        }
        raf = requestAnimationFrame(tick);
      }
      tick();
    } catch {
      safeText(
        "[data-alert]",
        "Audio playback is unavailable in this browser. The note and waveform views remain interactive.",
      );
    }
  }
  function toggleVideo() {
    if (videoPlaying) {
      stop();
      return;
    }
    videoPlaying = true;
    safeText('[data-act="video"]', "Pause clips");
    if (state.frame === MAX_FRAME) state.frame = 0;
    const start = performance.now() - (state.frame * 1000) / FRAME_RATE;
    paint();
    function tick(now) {
      if (!videoPlaying || disposed) return;
      const frame = Math.min(
        MAX_FRAME,
        Math.floor(((now - start) * FRAME_RATE) / 1000),
      );
      if (frame !== state.frame) {
        state.frame = frame;
        paint();
        if (state.stage === 1)
          safeText(
            "[data-readout]",
            "Frame " +
              frame +
              " begins at " +
              (frame / FRAME_RATE).toFixed(2) +
              " seconds.",
          );
      }
      if (now - start >= DURATION * 1000) {
        stop();
        return;
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
  }
  function click(e) {
    const btn = e.target.closest("button");
    if (!btn || !root.contains(btn)) return;
    if (btn.hasAttribute("data-stage") || btn.hasAttribute("data-stage-go")) {
      go(
        Number(btn.dataset.stage ?? btn.dataset.stageGo),
        btn.hasAttribute("data-stage-go"),
      );
      return;
    }
    const act = btn.dataset.act;
    if (act === "video") {
      toggleVideo();
      return;
    }
    if (act?.startsWith("audio-")) {
      playAudio(act.slice(-1));
      return;
    }
    if (btn.hasAttribute("data-answer")) {
      state.answer = Number(btn.dataset.answer);
      feedback();
      return;
    }
    stop();
    if (act === "seed") {
      const increment =
        1 + (crypto.getRandomValues(new Uint32Array(1))[0] % 99998);
      state.seed = 1 + ((state.seed - 1 + increment) % 99999);
      $('[data-input="seed"]').value = state.seed;
    } else if (btn.hasAttribute("data-preset") || act === "clear") {
      state.context =
        act === "clear" ? "" : data.presets[Number(btn.dataset.preset)][1];
      $('[data-input="context"]').value = state.context;
    } else if (act === "teach") {
      const cue = $("[data-cue]").value,
        i = Number($("[data-example]").value);
      const prior = model
        .generate(cue, state.seed)
        .trace.find((t) => t.field === focusField);
      const normalized = model.teach(focusField, cue, i);
      if (!normalized) {
        safeText(
          "[data-taught]",
          "Enter a cue of up to 32 English letters, numbers and spaces, starting with a letter.",
        );
        return;
      }
      training = model.describe();
      const after = model
        .generate(normalized, state.seed)
        .trace.find((t) => t.field === focusField);
      const target = teachExamples[i].label,
        index = after.labels.indexOf(target);
      const priorText = prior.probs
        ? (100 * prior.probs[index]).toFixed(1) + "%"
        : "an application default";
      teachMessage =
        "“" +
        normalized +
        "” now has " +
        (100 * after.probs[index]).toFixed(1) +
        "% learned probability for " +
        target +
        " (previously " +
        priorText +
        "). " +
        training.rows +
        " captioned observations in this model.";
      state.context = state.context.trim().endsWith(normalized)
        ? state.context
        : (state.context.trim() + " " + normalized).trim();
      safeText("[data-taught]", teachMessage);
    } else if (act === "compact") {
      const base = model.generate(state.base, state.seed);
      state.short = compactContext(base.spec, modelA.spec);
      $('[data-input="short"]').value = state.short;
    }
    renderOutputs();
  }
  function input(e) {
    const key = e.target.dataset.input;
    if (!key) return;
    if (key === "seed" && (!e.target.value || !e.target.validity.valid)) return;
    stop();
    state[key] = ["base", "context", "short", "view"].includes(key)
      ? e.target.value
      : Number(e.target.value);
    renderOutputs();
  }
  function blur(e) {
    if (e.target.dataset.input === "seed") e.target.value = state.seed;
  }
  root.addEventListener("click", click);
  root.addEventListener("input", input);
  root.addEventListener("focusout", blur);
  stagePanel();
  return () => {
    disposed = true;
    stop();
    root.removeEventListener("click", click);
    root.removeEventListener("input", input);
    root.removeEventListener("focusout", blur);
    if (ac && ac.state !== "closed") ac.close().catch(() => {});
    root.remove();
  };
}
