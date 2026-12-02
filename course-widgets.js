// All scores, weights, timing assumptions and venue records below are local teaching fixtures.
const css = `
.uw-lab{--w-ink:#193c38;--w-fade:#526661;--w-line:#d6e3db;--w-green:#237560;--w-soft:#edf5ef;display:grid;gap:16px;color:var(--w-ink);font:inherit;min-width:0}
.uw-lab *{box-sizing:border-box}.uw-lab .uw-controls{display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px 18px}
.uw-lab .uw-field{display:grid;align-content:start;gap:6px;flex:1 1 170px;min-width:0;max-width:100%;font-size:.89rem;line-height:1.35;font-weight:650;color:var(--w-ink)}
.uw-lab select,.uw-lab input:not([type=range]),.uw-lab textarea{width:100%;min-width:0;border:1px solid #a8bdb3;border-radius:9px;background:#fff;color:var(--w-ink);font:inherit;font-weight:450;padding:9px 11px}
.uw-lab select{appearance:auto}.uw-lab textarea{resize:vertical;min-height:76px}.uw-lab input[type=range]{width:100%;margin:0;accent-color:var(--w-green)}
.uw-lab .uw-buttons{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.uw-lab .uw-btn{background:#fff;border:1px solid #9aafa6;color:#184d40;padding:8px 14px;border-radius:18px;font:inherit;font-size:.89rem;font-weight:650;cursor:pointer}.uw-lab .uw-btn:active{transform:translateY(1px)}.uw-lab .uw-btn:disabled{opacity:.55;cursor:default}
.uw-lab :is(button,input,select,textarea):focus-visible{outline:3px solid #4a6fd0;outline-offset:3px}
.uw-lab .uw-development{padding:10px 14px;border:1px solid var(--w-line);border-radius:10px}.uw-lab .uw-development summary{cursor:pointer;color:#245d50;font-weight:650;line-height:1.45}.uw-lab .uw-development p{margin-top:8px}.uw-lab .uw-development summary:focus-visible{outline:3px solid #4a6fd0;outline-offset:3px}
.uw-lab .uw-result{display:grid;gap:12px;background:linear-gradient(130deg,#f0f6ef,#f8faf5);border:1px solid var(--w-line);border-radius:14px;padding:clamp(14px,3vw,22px);overflow-wrap:anywhere;min-width:0}
.uw-lab .uw-stat{display:grid;gap:3px}.uw-lab .uw-big{font-size:clamp(1.25rem,3vw,1.65rem);line-height:1.2;letter-spacing:-.035em;font-weight:700;color:var(--w-ink)}.uw-lab .uw-note{font-size:.9rem;line-height:1.55;color:var(--w-fade);margin:0}
.uw-lab .uw-rows{display:grid;gap:8px}.uw-lab .uw-row{display:grid;grid-template-columns:minmax(55px,1fr) minmax(38px,2fr) minmax(48px,auto);align-items:center;gap:10px;font-size:.86rem;line-height:1.35}.uw-lab .uw-row b{font-variant-numeric:tabular-nums;text-align:right;color:var(--w-ink)}
.uw-lab .uw-track{display:block;height:9px;border-radius:6px;background:#dbe6dc;overflow:hidden}.uw-lab .uw-fill{display:block;height:100%;border-radius:inherit;background:var(--w-green);transition:width 220ms ease-out}
.uw-lab .uw-chips{display:flex;flex-wrap:wrap;gap:6px}.uw-lab .uw-chip{border-radius:7px;background:#dce9e0;color:#193f35;padding:4px 8px;font:.83rem/1.45 ui-monospace,monospace;overflow-wrap:anywhere}.uw-lab .uw-chip:nth-child(3n+2){background:#e4e5f5;color:#413b6e}.uw-lab .uw-chip:nth-child(3n){background:#dce9f6;color:#2b4966}
.uw-lab .uw-code{white-space:pre-wrap;overflow-wrap:anywhere;font:.86rem/1.6 ui-monospace,monospace;padding:11px 13px;border-radius:8px;background:#fff;border:1px solid var(--w-line);margin:0;color:var(--w-ink)}
.uw-lab .uw-matrix{display:grid;grid-template-columns:repeat(4,minmax(24px,1fr));gap:5px;max-width:360px}.uw-lab .uw-cell{border:1px solid #c2d1c5;background:#e8ede7;border-radius:5px;text-align:center;padding:6px 1px;color:#62766b;font:600 .83rem/1.4 ui-monospace,monospace}.uw-lab .uw-cell.done{background:#367459;color:white;border-color:#367459}
@media(prefers-reduced-motion:reduce){.uw-lab .uw-fill{transition:none}}
`;

function element(tag, name, text) {
  const el = document.createElement(tag);
  if (name) el.className = name;
  if (text !== undefined) el.textContent = text;
  return el;
}
function stat(title, detail) {
  const el = element("div", "uw-stat");
  el.append(element("strong", "uw-big", title));
  if (detail) el.append(note(detail));
  return el;
}
const note = (text) => element("p", "uw-note", text);
const code = (text) => element("pre", "uw-code", text);
function chips(items) {
  const el = element("div", "uw-chips");
  items.forEach((item) => el.append(element("span", "uw-chip", item)));
  return el;
}
const palette = ["#287359", "#6974ac", "#4387a2", "#867c57"];
function bars(items) {
  const box = element("div", "uw-rows");
  items.forEach(([label, ratio, value], i) => {
    const row = element("div", "uw-row");
    const track = element("span", "uw-track");
    track.setAttribute("aria-hidden", "true");
    const fill = element("span", "uw-fill");
    fill.style.width = Math.max(0, Math.min(1, ratio)) * 100 + "%";
    fill.style.backgroundColor = palette[i % palette.length];
    track.append(fill);
    row.append(element("span", "", label), track, element("b", "", value));
    box.append(row);
  });
  return box;
}
function ui(container) {
  const lab = element("section", "uw-lab");
  lab.setAttribute("aria-label", "Interactive lesson experiment");
  const style = element("style", "", css);
  const controls = element("div", "uw-controls");
  const result = element("div", "uw-result");
  result.setAttribute("aria-live", "polite");
  result.setAttribute("aria-atomic", "true");
  lab.append(style, controls, result);
  container.replaceChildren(lab);
  let draw = () => {};
  const field = (name, input) => {
    const label = element("label", "uw-field");
    const caption = element("span", "", name);
    label.append(caption, input);
    controls.append(label);
    return caption;
  };
  const on = (el, type) => el.addEventListener(type, () => draw());
  return {
    context(title, body) {
      const details = element("details", "uw-development");
      details.append(element("summary", "", title), note(body));
      lab.append(details);
    },
    select(name, items, initial, onChange) {
      const el = element("select");
      for (const [value, label] of items) {
        const option = element("option", "", label);
        option.value = value;
        el.append(option);
      }
      if (initial !== undefined) el.value = String(initial);
      field(name, el);
      el.addEventListener("change", () => {
        if (onChange) onChange();
        draw();
      });
      return el;
    },
    range(name, min, max, value, step = 1) {
      const el = element("input");
      Object.assign(el, { type: "range", min, max, step, value });
      const caption = field(name, el);
      const display = () => {
        caption.textContent = name + " · " + el.value;
      };
      el.addEventListener("input", display);
      display();
      on(el, "input");
      return el;
    },
    text(name, value, multiline = false) {
      const el = element(multiline ? "textarea" : "input");
      el.value = value;
      el.maxLength = 1200;
      field(name, el);
      on(el, "input");
      return el;
    },
    buttons(items) {
      const box = element("div", "uw-buttons");
      const btns = items.map(([name, action]) => {
        const btn = element("button", "uw-btn", name);
        btn.type = "button";
        btn.addEventListener("click", () => {
          action();
          draw();
        });
        box.append(btn);
        return btn;
      });
      controls.append(box);
      return btns;
    },
    render(fn) {
      draw = () => result.replaceChildren(...fn());
      draw();
    },
  };
}
const pct = (n) => (n * 100).toFixed(1) + "%";
function softmax(scores) {
  const max = Math.max(...scores);
  const weights = scores.map((s) => Math.exp(s - max));
  const total = weights.reduce((sum, n) => sum + n, 0);
  return weights.map((n) => n / total);
}
function probBars(names, p) {
  return bars(names.map((n, i) => [n, p[i], pct(p[i])]));
}
const destinationNames = ["Park", "Zoo", "Museum", "Lake"];
const packedPieces = [
  "zookeeper",
  "keeper",
  "zoo",
  "Where",
  "should",
  "today",
  "step-free",
  "museum",
  "animal",
  "park",
  " the",
  " go",
  " to",
];
function tokenize(text, packed) {
  const pieces = [];
  let offset = 0;
  while (offset < text.length) {
    const piece =
      (packed && packedPieces.find((p) => text.startsWith(p, offset))) ||
      String.fromCodePoint(text.codePointAt(offset));
    const id =
      piece.length === 1 || Array.from(piece).length === 1
        ? piece.codePointAt(0)
        : 1114112 + packedPieces.indexOf(piece);
    pieces.push({ piece, id });
    offset += piece.length;
  }
  return pieces;
}
function patterns(u) {
  const context = u.select("Conversation before the question", [
    ["plain", "No animal clue"],
    ["animal", "“My dad was a zookeeper.”"],
  ]);
  u.render(() => {
    const counts = context.value === "plain" ? [4, 2, 3, 1] : [0, 4, 1, 0];
    const total = counts.reduce((a, b) => a + b);
    return [
      stat("“Go to the ___.”", "Next destination in a counted example set"),
      bars(
        destinationNames.map((name, i) => [
          name,
          counts[i] / total,
          counts[i] + "/" + total + " · " + pct(counts[i] / total),
        ]),
      ),
      note(
        "Two independent teaching groups. The no-clue group has ten visits. The animal-clue group has five. The settings are fixed while you switch groups.",
      ),
    ];
  });
}
function tokens(u) {
  const input = u.text("Text to encode", "zookeeper");
  const dictionary = u.select("Teaching vocabulary", [
    ["chars", "One character at a time"],
    ["packed", "Add common pieces"],
  ]);
  u.render(() => {
    const pieces = tokenize(input.value, dictionary.value === "packed");
    return [
      stat(
        pieces.length + " teaching token" + (pieces.length === 1 ? "" : "s"),
        "Each chip shows the piece and its dictionary ID.",
      ),
      chips(
        pieces
          .slice(0, 80)
          .map(
            ({ piece, id }) =>
              piece.replaceAll(" ", "␣").replaceAll("\n", "↵") + " · " + id,
          ),
      ),
      note(
        (pieces.length > 80 ? "First 80 pieces shown. " : "") +
          "This longest-match dictionary falls back to Unicode code points. Production tokenizers can use byte pairs and different IDs.",
      ),
    ];
  });
}
function vectors(u) {
  const preference = u.range("Art preference (%)", 0, 100, 20, 5);
  u.render(() => {
    const art = Number(preference.value) / 100,
      animals = 1 - art;
    const places = [
      ["Zoo", 1, 0.1],
      ["Sculpture garden", 0.35, 0.65],
      ["Gallery", 0.05, 1],
    ];
    const rows = places.map(([n, a, b]) => [n, a * animals + b * art, a, b]);
    const [winner, score, x, y] = rows.reduce((a, b) => (a[1] >= b[1] ? a : b));
    return [
      stat(
        winner + " is closest by this score",
        "Visitor preference vector [" +
          animals.toFixed(2) +
          " animals, " +
          art.toFixed(2) +
          " art]",
      ),
      bars(rows.map(([n, s]) => [n, s, s.toFixed(2)])),
      code(
        winner +
          " = " +
          x +
          " × " +
          animals.toFixed(2) +
          " + " +
          y +
          " × " +
          art.toFixed(2) +
          " = " +
          score.toFixed(2),
      ),
      note(
        "The coordinates and axis names are hand-designed. Scores are dot products and carry no probability units.",
      ),
    ];
  });
}
function attention(u) {
  const q = u.select("Query signal", [
    ["animal", "Animal care"],
    ["sport", "Sports team"],
    ["both", "Both equally"],
  ]);
  u.render(() => {
    const queries = { animal: [1, 0], sport: [0, 1], both: [0.5, 0.5] };
    const query = queries[q.value];
    const keys = [
      [4, 0],
      [0, 4],
      [1, 1],
    ];
    const values = [1, -1, 0];
    const scores = keys.map(
      (k) => (query[0] * k[0] + query[1] * k[1]) / Math.sqrt(2),
    );
    const shares = softmax(scores);
    const mix = shares.reduce((sum, p, i) => sum + p * values[i], 0);
    return [
      stat(
        "Mixed signal " + (mix > 0 ? "+" : "") + mix.toFixed(2),
        "One toy head. +1 means animal signal and −1 means sports signal.",
      ),
      probBars(["lion · +1", "goal · −1", "today · 0"], shares),
      code(
        "query = [" +
          query.join(", ") +
          "]\nkeys = [4, 0], [0, 4], [1, 1]\nscaled dot products = " +
          scores.map((v) => v.toFixed(2)).join(", "),
      ),
      note(
        "Softmax sets the mixing shares. The output is their weighted sum of the three values. Production heads usually mix vectors with many components.",
      ),
    ];
  });
}
function sampling(u) {
  const temp = u.range("Temperature", 0.2, 2, 1, 0.1);
  const top = u.range("Top-p threshold", 0.1, 1, 1, 0.05);
  let seed = 73;
  u.buttons([
    [
      "Next draw",
      () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      },
    ],
    [
      "Reset draw",
      () => {
        seed = 73;
      },
    ],
  ]);
  u.render(() => {
    const uniform =
      ((Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const raw = softmax(
      [2.3, 1.8, 1.0, 0.3].map((v) => v / Number(temp.value)),
    );
    let cumulative = 0;
    const kept = raw.map((p) => {
      if (cumulative >= Number(top.value)) return 0;
      cumulative += p;
      return p;
    });
    const probs = kept.map((p) => p / cumulative);
    let total = 0;
    const chosen = probs.findIndex((p) => (total += p) > uniform);
    return [
      stat(
        "“Go to the " + destinationNames[chosen].toLowerCase() + ".”",
        "Random draw " +
          uniform.toFixed(4) +
          " sampled from the final distribution.",
      ),
      probBars(destinationNames, probs),
      code(
        "logits = [2.3, 1.8, 1.0, 0.3]\nselected log probability = ln(" +
          probs[chosen].toFixed(4) +
          ") = " +
          Math.log(probs[chosen]).toFixed(3),
      ),
      note(
        "Four teaching tokens. Zero means the top-p cutoff excluded a candidate. The seed controls the draw independently of temperature.",
      ),
    ];
  });
}
function gradient(u) {
  const rate = u.range("Learning rate", 0.1, 2, 0.5, 0.1);
  let weight = 0,
    steps = 0;
  const prob = () => 1 / (1 + Math.exp(-weight));
  u.buttons([
    [
      "Train one step",
      () => {
        weight += Number(rate.value) * (1 - prob());
        steps++;
      },
    ],
    [
      "Reset weight",
      () => {
        weight = 0;
        steps = 0;
      },
    ],
  ]);
  u.render(() => {
    const p = prob();
    return [
      stat(
        "Loss " + (-Math.log(p)).toFixed(4),
        "After " +
          steps +
          " gradient " +
          (steps === 1 ? "step" : "steps") +
          " on the same zoo example.",
      ),
      probBars(["zoo", "other"], [p, 1 - p]),
      code(
        "weight = " +
          weight.toFixed(4) +
          "\np(zoo) = 1 / (1 + exp(−weight))\ngradient = p(zoo) − 1 = " +
          (p - 1).toFixed(4) +
          "\nnext weight = weight − rate × gradient",
      ),
      note(
        "A real one-weight logistic learner. Large networks distribute gradients across many layers and examples.",
      ),
    ];
  });
}
function data(u) {
  const copies = u.range("Extra copies of one zoo note", 0, 20, 0);
  u.render(() => {
    const n = Number(copies.value),
      p = (3 + n) / (5 + n),
      actual = 0.6;
    return [
      stat(
        pct(p) + " predicted zoo visits",
        "Training on " + (5 + n) + " records from five distinct visitor notes.",
      ),
      bars([
        ["Training estimate", p, pct(p)],
        ["Held-out frequency", actual, "6/10 · 60%"],
      ]),
      code(
        "Training records  " +
          (3 + n) +
          " zoo + 2 museum\nFrequency gap     " +
          (100 * (p - actual)).toFixed(1) +
          " percentage points",
      ),
      note(
        "The held-out set contains ten different visitor records. This toy set deliberately shares the original 60% mix. Real samples fluctuate.",
      ),
    ];
  });
}
function preferences(u) {
  const rubric = u.select("Preference rubric", [
    ["short", "Favor brevity"],
    ["source", "Favor source attribution"],
  ]);
  const replies = [
    "“Yes.”",
    "“Yes, at nine.”",
    "“At nine, per the posted hours.”",
  ];
  const logits = [0, 0, 0];
  let steps = 0;
  const rewards = () => (rubric.value === "short" ? [1, 0.5, 0] : [0, 0.1, 1]);
  u.buttons([
    [
      "Teach this preference",
      () => {
        const p = softmax(logits),
          r = rewards(),
          expected = p.reduce((s, v, i) => s + v * r[i], 0);
        p.forEach((v, i) => {
          logits[i] += 1.5 * v * (r[i] - expected);
        });
        steps++;
      },
    ],
    [
      "Reset policy",
      () => {
        logits.fill(0);
        steps = 0;
      },
    ],
  ]);
  u.render(() => {
    const p = softmax(logits);
    return [
      stat(
        steps + " preference " + (steps === 1 ? "update" : "updates"),
        "Candidate probabilities under the current miniature policy.",
      ),
      probBars(replies, p),
      code(
        "Current rubric rewards = [" +
          rewards().join(", ") +
          "]\nExpected reward = " +
          p.reduce((s, v, i) => s + v * rewards()[i], 0).toFixed(3),
      ),
      note(
        "Changing the rubric only changes the scoring rule until you train. Each click takes one gradient step on expected reward across all three answers.",
      ),
    ];
  });
}
function evaluation(u) {
  const cases = u.select("Held-out cases", [
    ["positive", "Purchases only"],
    ["all", "Purchases and refunds"],
  ]);
  u.render(() => {
    const casesAll = [
      [1.5, 2],
      [2.5, 3],
      [-1.5, -2],
      [-2.5, -3],
    ];
    const selected = cases.value === "all" ? casesAll : casesAll.slice(0, 2);
    const methods = [
      Math.round,
      (x) => Math.sign(x) * Math.floor(Math.abs(x) + 0.5),
    ];
    const tallies = methods.map(
      (f) => selected.filter(([v, expected]) => f(v) === expected).length,
    );
    const traces = selected.map(([v, e]) =>
      [v, e, ...methods.map((f) => f(v))]
        .map((s) => String(s).padStart(7))
        .join(" "),
    );
    return [
      stat(
        selected.length + " cases executed",
        "Rule: round exact half-dollar ties away from zero.",
      ),
      bars(
        tallies.map((t, i) => [
          "Candidate " + (i ? "B" : "A"),
          t / selected.length,
          t + "/" + selected.length + " passed",
        ]),
      ),
      code("  Input  Expect       A       B\n" + traces.join("\n")),
      note(
        "A uses Math.round. B multiplies the sign by floor(abs(x) + 0.5). The browser executes both functions on the same inputs.",
      ),
    ];
  });
}
function parallel(u) {
  let round = 0;
  const lanes = u.select(
    "Arithmetic lanes",
    [
      [1, "1 lane"],
      [4, "4 lanes"],
      [16, "16 lanes"],
    ],
    1,
    () => {
      round = 0;
    },
  );
  const [advance] = u.buttons([
    [
      "Advance one round",
      () => {
        round++;
      },
    ],
    [
      "Start again",
      () => {
        round = 0;
      },
    ],
  ]);
  function refresh() {
    const count = Number(lanes.value),
      total = Math.ceil(16 / count);
    const finished = Math.min(16, round * count),
      grid = element("div", "uw-matrix");
    for (let job = 0; job < 16; job++) {
      const a = Math.floor(job / 4) + 1,
        b = (job % 4) + 1;
      const cell = element(
        "span",
        "uw-cell" + (job < finished ? " done" : ""),
        job < finished ? String(a * 2 + b) : "·",
      );
      cell.setAttribute(
        "aria-label",
        "Job " +
          (job + 1) +
          (job < finished ? " result " + (a * 2 + b) : " pending"),
      );
      grid.append(cell);
    }
    advance.disabled = round >= total;
    return [
      stat(
        finished + " / 16 jobs complete",
        "Round " +
          Math.min(round, total) +
          " of " +
          total +
          " at " +
          count +
          " " +
          (count === 1 ? "lane" : "lanes") +
          ".",
      ),
      grid,
      code(
        "Cell (row, column) = row × 2 + column × 1\nFirst job = 1 × 2 + 1 × 1 = 3",
      ),
      note(
        "Ideal schedule with all inputs ready. Every lane computes a complete dot product in one teaching round. The chip clock and memory delays are omitted.",
      ),
    ];
  }
  u.render(refresh);
}
function memory(u) {
  const bandwidth = u.range("Memory bandwidth (GB/s)", 250, 4000, 1000, 250);
  const speed = u.range(
    "Compute speed (trillion operations/s)",
    250,
    4000,
    2000,
    250,
  );
  u.render(() => {
    const io = 8000 / Number(bandwidth.value),
      math = 4000 / Number(speed.value),
      duration = Math.max(io, math);
    return [
      stat(
        duration.toFixed(2) + " ms minimum per pass",
        io === math
          ? "Memory and compute bounds coincide."
          : (io > math ? "Memory traffic" : "Arithmetic") +
              " sets the larger bound.",
      ),
      bars([
        ["Memory", io / duration, io.toFixed(2) + " ms"],
        ["Compute", math / duration, math.toFixed(2) + " ms"],
      ]),
      code(
        "8 GB ÷ " +
          bandwidth.value +
          " GB/s = " +
          io.toFixed(2) +
          " ms\n4 trillion ops ÷ " +
          speed.value +
          " trillion ops/s = " +
          math.toFixed(2) +
          " ms",
      ),
      note(
        "Idealized lower bound for this layer. Transfers and arithmetic can overlap. Real processors also wait for dependencies and software.",
      ),
    ];
  });
}
function quantization(u) {
  const count = u.select("Model weights (billions)", [
    [28, "28 billion weights"],
    [8, "8 billion weights"],
  ]);
  const bits = u.select("Bits per weight", [
    [16, "16 bits"],
    [8, "8 bits"],
    [4, "4 bits"],
    [2, "2 bits"],
  ]);
  const weight = u.range("Example weight", -1, 1, 0.37, 0.01);
  u.render(() => {
    const n = Number(count.value),
      b = Number(bits.value),
      w = Number(weight.value);
    const levels = 2 ** b,
      index = Math.max(
        0,
        Math.min(levels - 1, Math.round(((w + 1) / 2) * (levels - 1))),
      );
    const rounded = -1 + (2 * index) / (levels - 1),
      size = (n * b) / 8;
    return [
      stat(
        size + " GB of raw weights",
        n +
          " billion × " +
          b +
          " bits ÷ 8 bits per byte. Decimal GB = one billion bytes.",
      ),
      bars([
        ["Original reference", 1, "56 GB"],
        ["Current weights", size / 56, size + " GB"],
      ]),
      code(
        "Uniform teaching grid on [−1, 1] · " +
          levels.toLocaleString("en-US") +
          " levels\nOriginal " +
          w.toFixed(2) +
          "  →  code " +
          index +
          "  →  decoded " +
          rounded.toFixed(5) +
          "\nAbsolute error = " +
          Math.abs(rounded - w).toFixed(5),
      ),
      note(
        "All bit depths here use a uniform fixed-point grid for comparison. Floating-point formats space levels differently. Storage excludes scales, metadata, buffers and cache.",
      ),
    ];
  });
}
function interconnect(u) {
  const bytes = u.select("Payload", [
    [1000, "1 KB · short control message"],
    [1000000, "1 MB · small tensor"],
    [1000000000, "1 GB · large tensor"],
  ]);
  u.render(() => {
    const n = Number(bytes.value);
    const copper = 0.1 + n / 100000; // in microseconds: 100 GB/s = 100,000 bytes per microsecond
    const optical = 2 + n / 400000;
    const longest = Math.max(copper, optical);
    return [
      stat(
        (copper < optical ? "Electrical" : "Optical") + " link finishes first",
        "Illustrative link assumptions. Decimal KB, MB and GB.",
      ),
      bars([
        ["Electrical", copper / longest, copper.toFixed(3) + " µs"],
        ["Optical", optical / longest, optical.toFixed(3) + " µs"],
      ]),
      code(
        "Electrical · 0.1 µs fixed + payload ÷ 100 GB/s\nOptical    · 2.0 µs fixed + payload ÷ 400 GB/s",
      ),
      note(
        "A microsecond (µs) is a millionth of a second. The higher fixed delay is an assumed example value. A real comparison needs length, encoding, transceivers and measured latency.",
      ),
    ];
  });
}
function silicon(u) {
  const volume = u.range("Total requests", 10, 1000, 100, 10);
  const versions = u.range("Distinct base models", 1, 10, 1);
  u.render(() => {
    const n = Number(volume.value),
      v = Number(versions.value);
    const chip = v * 120 + n,
      flex = v * 4 + n * 3,
      max = Math.max(chip, flex);
    return [
      stat(
        chip === flex
          ? "Both designs tie"
          : (chip < flex ? "Fixed weights" : "Programmable weights") +
              " use fewer work units",
        "Same total request volume spread across " +
          v +
          " base " +
          (v === 1 ? "model" : "models") +
          ".",
      ),
      bars([
        ["Fixed design", chip / max, chip + " units"],
        ["Programmable", flex / max, flex + " units"],
      ]),
      code(
        "Fixed = 120 × versions + 1 × requests\nProgrammable = 4 × versions + 3 × requests\nBreak-even = " +
          58 * v +
          " total requests",
      ),
      note(
        "These invented work units illustrate amortization. They do not measure chip speed, cost or energy. A new fixed base model incurs setup again in this exercise.",
      ),
    ];
  });
}
function request(u) {
  let stage = 0;
  const route = u.select(
    "Available tools",
    [
      ["none", "No lookup"],
      ["hours", "Local hours lookup"],
    ],
    "none",
    () => {
      stage = 0;
    },
  );
  const traces = () => {
    const common = [
      ["Chat box", "User message", "When does Fern Zoo open?"],
      [
        "Application",
        "Assembled request",
        JSON.stringify(
          {
            instructions: "Use venue data or say when hours are unknown.",
            input: "When does Fern Zoo open?",
            tools: route.value === "hours" ? ["lookup_hours"] : [],
          },
          null,
          2,
        ),
      ],
      [
        "Model service",
        "Tokenize and run inference",
        "Text → token IDs → embeddings → network layers → next-token scores.",
      ],
    ];
    if (route.value === "hours")
      common.push(
        ["Model service", "Tool call", 'lookup_hours({ venue: "Fern Zoo" })'],
        [
          "Application",
          "Tool result",
          '{"source":"fictional local timetable","opens":"09:00"}',
        ],
        [
          "Model service",
          "Generated reply",
          "The local timetable lists Fern Zoo opening at 9 a.m.",
        ],
      );
    else
      common.push([
        "Model service",
        "Generated reply",
        "I don’t have verified opening hours for Fern Zoo.",
      ]);
    common.push(["Chat box", "Visible answer", common.at(-1)[2]]);
    return common;
  };
  const [next] = u.buttons([
    [
      "Next stage",
      () => {
        stage = Math.min(stage + 1, traces().length - 1);
      },
    ],
    [
      "Restart request",
      () => {
        stage = 0;
      },
    ],
  ]);
  function draw() {
    const trace = traces(),
      i = Math.min(stage, trace.length - 1),
      s = trace[i];
    next.disabled = i === trace.length - 1;
    return [
      stat(s[0], "Stage " + (i + 1) + " of " + trace.length + " · " + s[1]),
      code(s[2]),
      chips(trace.slice(0, i + 1).map((row) => row[1])),
      note(
        "A scripted local trace. The request object is an illustrative message envelope. No network service or external tool is called.",
      ),
    ];
  }
  u.render(draw);
}
function windowBudget(u) {
  const records = u.range("Evidence records", 0, 6, 2);
  const reserve = u.range("Reply allowance (tokens)", 8, 96, 32, 8);
  u.render(() => {
    const evidence = Number(records.value) * 20,
      output = Number(reserve.value),
      total = 32 + evidence + output,
      free = 128 - total;
    return [
      stat(
        free < 0 ? -free + " tokens over budget" : free + " tokens available",
        total + " requested / 128-token teaching window.",
      ),
      bars([
        ["Instructions + question", 32 / 128, "32"],
        ["Evidence records", evidence / 128, String(evidence)],
        ["Reply reserve", output / 128, String(output)],
      ]),
      code("32 + " + evidence + " + " + output + " = " + total + " tokens"),
      note(
        free < 0
          ? "This local planner rejects the request. Reduce evidence or output reserve, or compact history before sending."
          : "The planned request fits. A model may finish its reply early. Real providers also count message structure and tool definitions.",
      ),
    ];
  });
}
const teachingCount = (s) =>
  (s.match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) || []).length;
const venues = [
  { name: "Hilltop Zoo", price: 10, step: false, animal: true },
  { name: "River Aquarium", price: 18, step: true, animal: true },
  { name: "Fern Animal Center", price: 10, step: true, animal: true },
  { name: "Town Gallery", price: 4, step: true, animal: false },
];
function facts(text) {
  return {
    animal: /\b(animal(?:s)?|wildlife)\b/i.test(text),
    budget: /\$\s*12\b|\b12\s*dollars\b/i.test(text),
    access: /\bstep[- ]free\b/i.test(text),
  };
}
function eligible(v, requirements) {
  return (
    (!requirements.animal || v.animal) &&
    (!requirements.budget || v.price <= 12) &&
    (!requirements.access || v.step)
  );
}
function showVenue(v) {
  return (
    v.name +
    " · $" +
    v.price +
    " · " +
    (v.step ? "step-free entrance" : "stairs only") +
    " · " +
    (v.animal ? "animals" : "art")
  );
}
function compaction(u) {
  const options = [
    [
      "Full transcript",
      "Yesterday I mentioned that my dad worked with animals. I would really like an animal outing today. We need a step-free entrance, and I only have $12 for admission. I liked my last visit, and the weather looks lovely this morning.",
    ],
    ["Loose summary", "The visitor likes animals."],
    ["Constraint handoff", "Animals. Step-free entrance. Budget $12."],
  ];
  const version = u.select(
    "Context for the next turn",
    options.map(([name], i) => [i, name]),
  );
  u.render(() => {
    const text = options[Number(version.value)][1],
      requirements = facts(text);
    const available = venues.filter((v) => eligible(v, requirements));
    const choice = available[0],
      passed = eligible(choice, facts(options[0][1]));
    return [
      stat(
        passed
          ? "Original requirements met"
          : "Original access requirement missed",
        teachingCount(text) +
          " word-or-punctuation tokens in the teaching counter.",
      ),
      code(text),
      chips([
        requirements.animal ? "Animals retained" : "Animal goal absent",
        requirements.access ? "Access retained" : "Access absent",
        requirements.budget ? "Budget retained" : "Budget absent",
      ]),
      note(
        "First eligible catalog result: " +
          showVenue(choice) +
          ". The picker uses the provided note. The result check uses the full original requirements.",
      ),
    ];
  });
}
function retrieval(u) {
  const query = u.text("Search query", "zoo entrance");
  const edition = u.select("Editions to search", [
    ["all", "All editions"],
    ["current", "Current only"],
  ]);
  const docs = [
    {
      id: "V1",
      edition: "Archived",
      text: "Zoo entrance: the old zoo entrance is on Ash Street.",
    },
    {
      id: "V2",
      edition: "Current",
      text: "Zoo entrance: visitors now enter by Pine Gate.",
    },
    {
      id: "M1",
      edition: "Current",
      text: "Museum entrance: use the east lobby.",
    },
  ];
  const words = (t) => t.toLowerCase().match(/[a-z]+/g) || [];
  u.render(() => {
    const search = new Set(words(query.value));
    const results = docs
      .filter((d) => edition.value === "all" || d.edition === "Current")
      .map((d) => ({
        ...d,
        score: words(d.text).filter((w) => search.has(w)).length,
      }))
      .sort((a, b) => b.score - a.score);
    const first = results[0];
    return [
      stat(
        first?.score
          ? "Retrieved " + first.id + " · " + first.edition
          : "No matching passage",
        "Keyword overlap counts matching occurrences. Equal scores retain catalog order.",
      ),
      bars(
        results.map((d) => [
          d.id + " · " + d.edition,
          d.score / Math.max(1, first?.score || 0),
          String(d.score) + " hits",
        ]),
      ),
      code(
        first?.score
          ? first.text
          : "No source to quote. Refine the search terms.",
      ),
      note(
        "All records and the source-grounded answer are local fixtures. A real retrieval pipeline must check meaning as well as word overlap.",
      ),
    ];
  });
}
function prompting(u) {
  const constraints = u.select("Visitor constraints", [
    ["none", "Animal outing"],
    ["budget", "Animals + $12 maximum"],
    ["access", "Animals + step-free"],
    ["both", "Animals + $12 + step-free"],
  ]);
  const format = u.select("Requested format", [
    ["prose", "One sentence"],
    ["example", 'Example: {"venue":"…","price":0}'],
  ]);
  u.render(() => {
    const req = {
      animal: true,
      budget: ["both", "budget"].includes(constraints.value),
      access: ["both", "access"].includes(constraints.value),
    };
    const candidates = venues.filter((v) => eligible(v, req)),
      choice = candidates[0];
    const prompt =
      "Pick the first animal outing from the catalog." +
      (req.budget ? " Budget $12." : "") +
      (req.access ? " Need step-free access." : "") +
      (format.value === "example"
        ? ' Match this example: {"venue":"Name","price":0}.'
        : " Answer in one sentence.");
    const reply =
      format.value === "example"
        ? JSON.stringify({ venue: choice.name, price: choice.price }, null, 2)
        : "Visit " + choice.name + " for $" + choice.price + " admission.";
    return [
      stat(
        candidates.length +
          " eligible " +
          (candidates.length === 1 ? "venue" : "venues"),
        "The local planner filters catalog order and formats its first eligible result.",
      ),
      code(prompt),
      chips(candidates.map((v) => v.name)),
      code(reply),
      note("Catalog: " + venues.map(showVenue).join(" / ") + "."),
    ];
  });
}
function efficiency(u) {
  const baseline =
    "Could you please help me figure out where to go today? I really want to see animals and I have a budget of $12. I also need step-free access. Please choose the first place from the supplied list that fits all of these requirements.";
  const brief = u.text("Brief supplied to the fixture planner", baseline, true);
  u.buttons([
    [
      "Try a compact brief",
      () => {
        brief.value = "Animals. $12. Step-free.";
      },
    ],
    [
      "Restore baseline",
      () => {
        brief.value = baseline;
      },
    ],
  ]);
  const lists = [
    [venues[3], venues[0], venues[1], venues[2]],
    [
      { name: "Coastal Aviary", price: 20, step: true, animal: true },
      { name: "North Gallery", price: 3, step: true, animal: false },
      { name: "Bee Garden", price: 5, step: false, animal: true },
      { name: "Otter House", price: 12, step: true, animal: true },
    ],
  ];
  u.render(() => {
    const req = facts(brief.value),
      results = lists.map((list) => list.find((v) => eligible(v, req)));
    const checks = results.map((v) =>
      eligible(v, { animal: true, budget: true, access: true }),
    );
    const count = teachingCount(brief.value),
      base = teachingCount(baseline);
    const difference = base - count;
    return [
      stat(
        checks.filter(Boolean).length + " / 2 venue tests pass",
        count +
          " teaching input tokens · " +
          Math.abs(difference) +
          (difference >= 0 ? " fewer" : " more") +
          " than the " +
          base +
          "-token baseline.",
      ),
      chips([
        req.animal ? "Animal goal found" : "Animal goal missing",
        req.budget ? "$12 limit found" : "$12 limit missing",
        req.access ? "Step-free found" : "Step-free missing",
      ]),
      code(
        results
          .map(
            (v, i) =>
              "List " +
              (i + 1) +
              " · " +
              (checks[i] ? "PASS" : "FAIL") +
              "\n" +
              showVenue(v),
          )
          .join("\n\n"),
      ),
      note(
        "Scoring rule: first eligible venue in each list must have animals, cost $12 or less, and offer step-free access. The parser accepts “animal,” “animals,” or “wildlife” for the goal, “$12” or “12 dollars” for budget, and “step-free” or “step free” for access. The counter counts words and punctuation separately. This fixed parser has no language understanding and does not read negations.",
      ),
    ];
  });
}

const experiments = {
  patterns,
  tokens,
  vectors,
  attention,
  sampling,
  gradient,
  data,
  preferences,
  evaluation,
  parallel,
  memory,
  quantization,
  interconnect,
  silicon,
  request,
  window: windowBudget,
  compaction,
  retrieval,
  prompting,
  efficiency,
};
export function mountLessonWidget(container, lesson) {
  const experiment = experiments[lesson.widget];
  if (!experiment) throw new Error("Missing experiment for " + lesson.id);
  const widget = ui(container);
  experiment(widget);
  if (lesson.development) widget.context(...lesson.development);
}
