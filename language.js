// Local supervised next-token models. The training pairs and the entire fit are included here.
const split = (text) =>
  String(text).match(
    /[\p{L}\p{N}_]+(?:['’][\p{L}\p{N}_]+)?|=>|\.{3}|[^\s]/gu,
  ) || [];
const escape = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const STOP = "⟨end⟩";
const percent = (n) => (n * 100).toFixed(1) + "%";
const fixtures = [
  { label: "Order numbers by value", input: [10, 2, 1], expected: [1, 2, 10] },
  {
    label: "Handle negatives and ties",
    input: [-1, -10, 2, 2],
    expected: [-10, -1, 2, 2],
  },
  { label: "Preserve the caller’s array", input: [8, 3, 5], preserve: true },
  { label: "Return a fresh empty array", input: [], expected: [], fresh: true },
];
// Word-presence features keep the weight table small enough to inspect in a browser.
const stop = new Set(
  "a an the I my me your we us is are was were be been do does did want like love would should go today something please give return function sort scores in on of for to with and at has have by some that it what where write javascript as must input"
    .toLowerCase()
    .split(" "),
);
const words = (text) => [
  ...new Set(
    split(text)
      .map((t) => t.toLowerCase())
      .filter((t) => /^[\p{L}]/u.test(t) && !stop.has(t)),
  ),
];
const rows = (entries, code = false) =>
  entries.map(([trainingInputs, item]) => {
    const full = code ? item.toString() : "Try the " + item;
    const continuation = code
      ? full.slice(full.indexOf("return ") + 7).trimStart()
      : item;
    return {
      trainingInputs,
      full,
      tokens: [...split(continuation), STOP],
      fn: code ? item : null,
    };
  });

const chatModel = {
  prefix: "Try the",
  prompt: "Where should I go today?",
  context: "My dad was a zookeeper.",
  focus: "zoo",
  presets: [
    ["Family detail", "My dad was a zookeeper."],
    ["Rainy-day art", "I enjoy paintings and gallery visits."],
    ["Coffee stop", "I want an espresso."],
    [
      "Wordy history",
      "My dad was a zookeeper. I spent the morning looking for my keys and answering old messages. We talked about traffic, grocery lists, my new notebook and what time we should leave for the afternoon. I have one hour today and a budget of ten dollars.",
    ],
    ["Clear", ""],
  ],
  rows: rows([
    [
      [
        "A place for a walk",
        "Go outdoors",
        "Trees and walking trails",
        "Walking outdoors",
        "A quiet walk",
        "Where should I go today?",
        "Some fresh air",
        "Where should we go?",
      ],
      "park for a quiet walk.",
    ],
    [
      [
        "Picnic with trees",
        "An outdoor picnic",
        "Where should I go today?",
        "Have a picnic outside",
      ],
      "park for a picnic.",
    ],
    [
      [
        "An art gallery",
        "Paintings in a gallery",
        "See an exhibition",
        "An afternoon of art",
        "What should we do?",
      ],
      "museum for a new exhibition.",
    ],
    [
      ["Art and history", "A gallery with paintings", "I like art"],
      "museum for an afternoon of art.",
    ],
    [
      ["Fresh coffee", "A good espresso", "Coffee and a latte"],
      "café for a coffee.",
    ],
    [["A café with pastries"], "café for a pastry."],
    [
      [
        "My sister is a zookeeper",
        "I am a zookeeper",
        "A zookeeper loves animals",
        "Penguins and wildlife",
      ],
      "zoo for the penguin exhibit.",
    ],
    [
      ["A zookeeper visits animals", "Wildlife and giraffes"],
      "zoo for a wildlife talk.",
    ],
  ]),
};
const codeModel = {
  prefix: "function sortScores(scores) { return",
  prompt: "Write a JavaScript function to sort scores.",
  context:
    "Sort numbers in numeric order. Return a copy and preserve the input.",
  focus: "[",
  presets: [
    [
      "Full contract",
      "Sort numbers in numeric order. Return a copy and preserve the input.",
    ],
    ["Numeric only", "Sort in numeric order."],
    ["Copy only", "Return a fresh copy."],
    [
      "Wordy history",
      "The input must stay unmodified and the order must be numeric. The project was discussed on Monday in our weekly planning meeting. The team also mentioned a future theme change and new icons for the product dashboard after the upcoming release.",
    ],
    ["Clear", ""],
  ],
  rows: rows(
    [
      [
        [
          "Sort scores",
          "Default order",
          "JavaScript sort",
          "Sort this list",
          "In place",
          "Default comparison",
          "The list may change",
          "Alphabetical scores",
          "Sort in place",
          "Sort the input",
        ],
        function sortScores(scores) {
          return scores.sort();
        },
      ],
      [
        [
          "Sort numbers in place",
          "Numerical order",
          "Use a numeric comparator",
          "Sort integers from smallest to largest",
          "Numeric in place",
          "Sort numbers numerically",
        ],
        function sortScores(scores) {
          return scores.sort((a, b) => a - b);
        },
      ],
      [
        [
          "Return a copy",
          "Fresh array with default order",
          "Preserve the original",
          "Leave the input unmodified",
          "Immutable copy",
        ],
        function sortScores(scores) {
          return [...scores].sort();
        },
      ],
      [
        [
          "Return a copy in numeric order",
          "Preserve the input and sort numbers",
          "Fresh array of sorted integers",
          "Immutable numeric sort",
          "Unmodified input, numerical order",
          "Return a fresh copy in numeric order",
        ],
        function sortScores(scores) {
          return [...scores].sort((a, b) => a - b);
        },
      ],
    ],
    true,
  ),
};

const guides = {
  chat: [
    {
      title: "Change one fact",
      body: "Keep the question and reply opening fixed. Clear Context B, then add “Family detail.” Compare the chance of zoo as the very next token.",
      q: "Why does zoo gain probability?",
      answers: [
        "A family detail changes the input",
        "The model retrains on this message",
      ],
      correct: 0,
      why: "Training stays fixed. The word zookeeper activates learned weights favoring the zoo continuation.",
    },
    {
      title: "Follow a single token",
      body: "In the token trace, select a different seed. Compare the draws, then lower temperature. At any step you can inspect the candidates after the exact prefix shown.",
      q: "At a fixed prefix, changing only the seed changes which quantity?",
      answers: ["The probabilities", "The random draw"],
      correct: 1,
      why: "Temperature reshapes the distribution. The seed controls draws from that distribution. Different draws can create different later prefixes.",
    },
    {
      title: "Fit the working window",
      body: "Load Wordy history and shrink the window until the early family detail drops out. Widen it, then try Compact cues. Check which real-world constraints the shorter version loses.",
      q: "Which detail can the cue compactor silently drop?",
      answers: [
        "The recognized zookeeper cue",
        "The ten-dollar spending limit",
      ],
      correct: 1,
      why: "This compactor keeps recognized cues only. A human-written brief should preserve the budget, goal, and other constraints even if this tiny model cannot use them.",
    },
    {
      title: "Write a brief that travels",
      body: "Try “I like wildlife. I have one hour and $10. Suggest one nearby visit and ask for my location first.” Look at the recognized cues and the finite answer set. Decide what extra evidence a real assistant needs.",
      q: "What would let an assistant verify a nearby option within budget?",
      answers: [
        "Repeat “nearby” three times",
        "Supply a location and current admission information",
      ],
      correct: 1,
      why: "A precise brief names the goal and constraints. A location plus current admission data makes the answer checkable. A confident token score cannot supply those facts.",
    },
  ],
  code: [
    {
      title: "Give the function a contract",
      body: "Clear Context B, then add Full contract. Compare the chances of “[” and “scores” immediately after return. One opening copies the array before sorting.",
      q: "What does the copying requirement favor here?",
      answers: ["An opening “[” for a fresh array", "A longer variable name"],
      correct: 0,
      why: "All copying examples in this small corpus start with a spread into a fresh array. More than one valid implementation exists in JavaScript.",
    },
    {
      title: "Test likely code",
      body: "Compare the two sampled implementations. The fixtures below execute both on real arrays. Try Numeric only and Copy only to discover the two independent requirements.",
      q: "Why do we test [10, 2, 1]?",
      answers: [
        "Its length proves efficiency",
        "It separates text order from numerical order",
      ],
      correct: 1,
      why: "JavaScript’s default sort compares string forms. It can produce [1, 10, 2]. A numeric comparator returns [1, 2, 10].",
    },
    {
      title: "Compact the repository brief",
      body: "Load Wordy history. Reduce the window until the early contract disappears, then restore the window and compact the cues. Compare budget, sampled source and fixture results.",
      q: "Which short brief retains both requirements?",
      answers: ["Numeric order. Fresh copy.", "Make it clean and efficient."],
      correct: 0,
      why: "A numeric comparator and a fresh output array address separate observations in the tests. General adjectives leave both behaviors open.",
    },
    {
      title: "Make success observable",
      body: "Edit the task to name the function, input type, mutation rule and an example. Vary the seed to sample another implementation. Read the individual checks before judging it.",
      q: "What does passing these four tests establish?",
      answers: [
        "Correctness on every JavaScript value",
        "The sampled code met these four checks",
      ],
      correct: 1,
      why: "The fixtures exercise specific inputs and properties. Production work also needs a supported-input contract and coverage for other relevant cases.",
    },
  ],
};

const fitCache = new WeakMap();
function probabilities(scores) {
  const max = Math.max(...scores),
    exp = scores.map((s) => Math.exp(s - max)),
    sum = exp.reduce((a, b) => a + b, 0);
  return exp.map((s) => s / sum);
}
// At each possible reply prefix, fit a multinomial logistic regression by full-batch gradient descent.
// Base logits are empirical log frequencies. Learned coefficients capture the effect of context words.
function fit(model, epochs) {
  if (!fitCache.has(model)) fitCache.set(model, new Map());
  const cache = fitCache.get(model);
  if (cache.has(epochs)) return cache.get(epochs);
  const nodes = new Map(),
    vocab = new Set();
  for (const row of model.rows) {
    for (const input of row.trainingInputs) {
      const features = words(input);
      features.forEach((w) => vocab.add(w));
      const prefix = [];
      for (const token of row.tokens) {
        const key = JSON.stringify(prefix);
        if (!nodes.has(key))
          nodes.set(key, {
            tokens: [],
            counts: [],
            data: [],
            weights: [],
            bias: [],
          });
        const node = nodes.get(key);
        let j = node.tokens.indexOf(token);
        if (j < 0) {
          j = node.tokens.length;
          node.tokens.push(token);
          node.counts.push(0);
        }
        node.counts[j]++;
        node.data.push({ features, j });
        prefix.push(token);
      }
    }
  }
  let before = 0,
    after = 0,
    predictions = 0;
  for (const node of nodes.values()) {
    node.bias = node.counts.map(Math.log);
    node.weights = node.tokens.map(() => Object.create(null));
    if (node.tokens.length === 1) continue;
    predictions += node.data.length;
    const score = (features) =>
      node.bias.map((bias, j) =>
        features.reduce((v, w) => v + (node.weights[j][w] || 0), bias),
      );
    const loss = () =>
      node.data.reduce(
        (v, row) => v - Math.log(probabilities(score(row.features))[row.j]),
        0,
      );
    before += loss();
    const seen = new Set(node.data.flatMap((e) => e.features));
    for (let pass = 0; pass < epochs; pass++) {
      const gradients = node.tokens.map(() => Object.create(null));
      for (const item of node.data) {
        const probs = probabilities(score(item.features));
        probs.forEach((p, j) => {
          const error = p - Number(j === item.j);
          item.features.forEach((w) => {
            gradients[j][w] = (gradients[j][w] || 0) + error;
          });
        });
      }
      node.weights.forEach((weights, j) => {
        for (const w of seen)
          weights[w] =
            (weights[w] || 0) * 0.997 -
            (1.8 * (gradients[j][w] || 0)) / node.data.length;
      });
    }
    after += loss();
  }
  const result = {
    nodes,
    vocab,
    before: before / predictions,
    after: after / predictions,
    epochs,
  };
  cache.set(epochs, result);
  return result;
}
function prepare(model, prompt, context, windowSize, training) {
  const contextTokens = split(context),
    promptTokens = split(prompt),
    prefixTokens = split(model.prefix);
  const reserved = Math.max(...model.rows.map((r) => r.tokens.length));
  const available = windowSize - reserved - prefixTokens.length;
  const all = [...contextTokens, ...promptTokens],
    retained = all.slice(-Math.max(1, available));
  const active = words(retained.join(" ")).filter((w) => training.vocab.has(w));
  return {
    active,
    reserved,
    total: all.length + prefixTokens.length,
    used: retained.length + prefixTokens.length,
    dropped: all.length - retained.length,
    retained,
    training,
  };
}
function distribution(model, request, path, temperature) {
  const node = request.training.nodes.get(JSON.stringify(path));
  const scores = node.bias.map((bias, j) =>
    request.active.reduce((v, w) => v + (node.weights[j][w] || 0), bias),
  );
  const top = scores.indexOf(Math.max(...scores));
  const prob =
    temperature === 0
      ? scores.map((_, j) => Number(j === top))
      : probabilities(scores.map((s) => s / temperature));
  return node.tokens.map((token, j) => ({ token, p: prob[j] }));
}
function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
function sample(model, request, temperature, seed) {
  const nextUniform = random(seed),
    path = [],
    steps = [];
  for (let i = 0; i < request.reserved; i++) {
    const options = distribution(model, request, path, temperature),
      u = nextUniform();
    let cumulative = 0;
    const picked =
      options.find((x) => (cumulative += x.p) > u) || options.at(-1);
    steps.push({ token: picked.token, u, p: picked.p });
    if (picked.token === STOP) break;
    path.push(picked.token);
  }
  const row = model.rows.find(
    (r) =>
      r.tokens.length === path.length + 1 &&
      path.every((t, i) => r.tokens[i] === t),
  );
  return { path, steps, row };
}
function runTests(row) {
  return fixtures.map((test) => {
    const arr = [...test.input],
      actual = row.fn(arr);
    const same = (a, b) =>
      a.length === b.length && a.every((v, i) => v === b[i]);
    const pass = test.preserve
      ? same(arr, test.input)
      : same(actual, test.expected) && (!test.fresh || actual !== arr);
    const observation = test.preserve
      ? "input " + JSON.stringify(arr)
      : "returned " +
        JSON.stringify(actual) +
        (test.fresh
          ? " · " + (actual === arr ? "same array" : "new array")
          : "");
    return { pass, observation };
  });
}
function compact(training, text) {
  return words(text)
    .filter((w) => training.vocab.has(w))
    .join(" ");
}
function displayPath(model, tokens, code) {
  let full = model.prefix;
  for (const t of tokens) {
    if (t === STOP) break;
    const attach = code
      ? /^[().,;\[\]]$/.test(t) || /[.([ ]$/.test(full)
      : /^[.,!?]$/.test(t);
    full += (attach ? "" : " ") + t;
  }
  return full;
}
function assetStyles() {
  if (document.querySelector("link[data-language-style]")) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("./language.css", import.meta.url);
  link.dataset.languageStyle = "";
  document.head.append(link);
}

export function mountLanguage(container, mode, options = {}) {
  assetStyles();
  const code = mode === "code",
    model = code ? codeModel : chatModel,
    guide = code ? guides.code : guides.chat;
  const root = document.createElement("section");
  root.className = "ulab";
  container.replaceChildren(root);
  const uid = "ul-" + Math.random().toString(36).slice(2);
  const state = {
    stage: 0,
    solved: new Set(),
    answer: null,
    trace: "B",
    step: 0,
    original: null,
    completed: false,
  };
  root.innerHTML = `
    <div class="ul-guide">
      <div class="ul-g-top"><span class="ul-kicker">Guided experiment</span><span data-ref="stagecount"></span></div>
      <div class="ul-track" aria-hidden="true">${guide.map(() => "<i></i>").join("")}</div>
      <h2 data-ref="stagehead"></h2><p data-ref="stagebody"></p>
    </div>
    <div class="ul-grid">
      <section class="ul-card ul-input"><div class="ul-head"><span class="ul-glyph" aria-hidden="true">≡</span><h3>Inputs</h3></div>
        <label for="${uid}-prompt">Shared ${code ? "task" : "question"}</label><textarea rows="2" id="${uid}-prompt" data-ref="prompt" maxlength="5000"></textarea>
        <label for="${uid}-context">Context B <small>A has no added context</small></label><textarea rows="3" id="${uid}-context" data-ref="context" maxlength="10000"></textarea>
        <div class="ul-chips" aria-label="Context examples">${model.presets.map(([label], i) => `<button type="button" data-preset="${i}">${label}</button>`).join("")}</div>
        <details class="ul-controls" data-ref="settings"><summary>Sampling &amp; token budget</summary>
          <label for="${uid}-temp">Temperature <output data-ref="tempOut"></output></label><input type="range" id="${uid}-temp" data-ref="temp" min="0" max="2" step="0.1" value="1">
          <p>At zero the highest-scoring next token wins. Higher values give smaller alternatives more of a chance.</p>
          <label for="${uid}-seed">Random seed</label><div class="ul-seed"><input type="number" min="0" max="4294967295" step="1" id="${uid}-seed" data-ref="seed" value="900"><button type="button" data-act="reseed">New seed</button></div>
          <label for="${uid}-window">Window <output data-ref="windowOut"></output></label><input type="range" id="${uid}-window" data-ref="window" min="48" max="192" step="4" value="128">
          <p>The window holds history, question, reply opening and space for the longest answer. Overflow removes the oldest input tokens first.</p>
          <div class="ul-chips"><button type="button" data-act="compact">Compact cues</button><button type="button" data-act="restore" disabled>Restore context</button></div><p data-ref="savings" role="status"></p>
        </details>
      </section>
      <section class="ul-card ul-chart"><div class="ul-head"><span class="ul-glyph" aria-hidden="true">∿</span><h3>Next-token probabilities</h3></div>
        <div class="ul-muted">Both replies start here</div><div class="ul-prefix"><code>${escape(model.prefix)}</code> <span>?</span></div>
        <div class="ul-legend"><span><i></i>A · baseline</span><span><i></i>B · with context</span></div>
        <div data-ref="first"></div><p class="ul-effect" data-ref="effect" role="status"></p>
      </section>
    </div>
    <section class="ul-card"><div class="ul-head"><span class="ul-glyph" aria-hidden="true">${code ? "{}" : "“"}</span><h3>${code ? "Sampled implementations" : "Sampled replies"}</h3></div>
      <div class="ul-outputs"><div><b>A · Baseline</b><pre data-ref="replyA"></pre></div><div><b>B · With context</b><pre data-ref="replyB"></pre></div></div>
      <p class="ul-muted">Both runs use the same seed and temperature. The bars describe possible next tokens. Each reply follows one sampled path.</p>
      ${code ? `<div class="ul-fixtures"><h4>Fixture results</h4><p>Each check calls the displayed function on a fresh array.</p><div data-ref="tests"></div></div>` : ""}
    </section>
    <details class="ul-card ul-fold" data-ref="tracePanel"><summary>Token-by-token trace</summary><div class="ul-fold-body">
      <p>Select a reply and a token. The two distributions below use the <strong>same exact preceding tokens</strong>, even if the independently sampled replies diverged.</p>
      <div class="ul-chips"><button type="button" data-trace="A">Trace A</button><button type="button" data-trace="B">Trace B</button></div>
      <div class="ul-tokenlist" data-ref="tokens" aria-label="Token positions"></div><div class="ul-prefix"><code data-ref="prefix"></code> <span>?</span></div>
      <div data-ref="detaildist"></div><p data-ref="draw" class="ul-muted"></p>
    </div></details>
    <details class="ul-card ul-fold" data-ref="budgetPanel"><summary>Window &amp; context inspection</summary><div class="ul-fold-body">
      <div data-ref="budget"></div><details><summary>View the retained B input</summary><pre class="ul-inspect" data-ref="kept"></pre></details>
      <p>Counts here use one token per word, punctuation mark or supported operator. Spaces cost zero in this lab. Production tokenizers split common character sequences differently. Real requests may also include message framing.</p>
    </div></details>
    <section class="ul-card ul-check"><span class="ul-kicker">Check your understanding</span><h3 data-ref="q"></h3><div class="ul-answers" data-ref="answers"></div>
      <p data-ref="feedback" role="status"></p><div class="ul-nav"><button type="button" data-act="back">Previous step</button><button type="button" class="ul-primary" data-act="next"></button></div>
    </section>
    <details class="ul-card ul-fold"><summary>Inspect the model &amp; sources</summary><div class="ul-fold-body">
      <p>Your browser fits a small conditional language model from the labeled examples below. It learns to predict the next token at each branch in a fixed tree of replies. The training pairs are authored educational data. The learned weights, probabilities and sampled tokens come from computation on this device.</p>
      <label for="${uid}-epochs">Training passes</label><select id="${uid}-epochs" data-ref="epochs"><option value="0">0 · frequency baseline</option><option value="5">5 passes</option><option value="25">25 passes</option><option value="100" selected>100 passes</option></select>
      <p data-ref="loss"></p><p>Think of a sound mixer. Each familiar input word adjusts a separate control for each possible next token. During training, an incorrect prediction nudges the controls toward the observed token. One pass uses every example. At zero passes, only the observed reply frequencies matter.</p>
      <details><summary>See the calculation for the first token in B</summary><div data-ref="weights" class="ul-math"></div></details>
      <p>At each branching prefix, a linear classifier starts with the natural log of each possible next token’s training count. It adds a learned weight per distinct familiar input word. Softmax converts the scores divided by temperature into probabilities. At zero temperature the highest score wins and ties follow corpus order.</p>
      <p>Training minimizes average negative log probability (cross-entropy) with a small weight penalty. A modern transformer learns its own representations and can generate open-ended replies. This miniature model uses whole-word features and can follow only branches present in its training corpus. It can miss negation, arbitrary deadlines and unfamiliar terms.</p>
      <h4>Training pairs · ${model.rows.reduce((v, row) => v + row.trainingInputs.length, 0)} examples</h4><p>Every line under a reply is a separate training input paired with that reply. Inspect or download this complete dataset.</p>
      <button type="button" data-act="download">Download training pairs (.json)</button>
      <div class="ul-corpus">${model.rows.map((row) => `<details><summary><b>×${row.trainingInputs.length}</b> <code>${escape(row.full)}</code></summary><ul>${row.trainingInputs.map((t) => `<li>${escape(t)}</li>`).join("")}</ul></details>`).join("")}</div>
      <h4>Read the original work</h4>
      <ul class="ul-sources"><li><a href="https://arxiv.org/abs/2005.14165" target="_blank" rel="noopener">Brown et al. · Learning from examples in the prompt (2020)</a></li>
      <li><a href="https://developers.openai.com/cookbook/examples/using_logprobs" target="_blank" rel="noopener">OpenAI Cookbook · Inspecting token log probabilities</a></li>
      <li><a href="https://github.com/openai/tiktoken" target="_blank" rel="noopener">OpenAI · Byte-pair encoding with tiktoken</a></li>
      <li><a href="${code ? "https://arxiv.org/abs/2107.03374" : "https://arxiv.org/abs/2307.03172"}" target="_blank" rel="noopener">${code ? "Chen et al. · Evaluating generated code with functional tests (2021)" : "Liu et al. · How position affects use of long contexts (2023)"}</a></li></ul>
    </div></details>`;
  const el = Object.fromEntries(
    Array.from(root.querySelectorAll("[data-ref]"), (x) => [x.dataset.ref, x]),
  );
  const action = (name) => root.querySelector('[data-act="' + name + '"]');
  el.prompt.value = model.prompt;
  el.context.value = model.context;
  let latest;
  function chart(distA, distB) {
    return [...distA]
      .sort(
        (x, y) =>
          Math.max(y.p, distB.find((t) => t.token === y.token).p) -
          Math.max(x.p, distB.find((t) => t.token === x.token).p),
      )
      .map((a) => {
        const b = distB.find((x) => x.token === a.token),
          label = escape(a.token);
        return `<div class="ul-bars"><code>${label}</code><div class="ul-bars-body"><div role="img" aria-label="Baseline probability ${percent(a.p)}"><i style="width:${a.p * 100}%"></i></div><div role="img" aria-label="Probability with context ${percent(b.p)}"><i style="width:${b.p * 100}%"></i></div></div><div class="ul-values"><span>${percent(a.p)}</span><strong>${percent(b.p)}</strong></div></div>`;
      })
      .join("");
  }
  function renderTrace() {
    const selected = latest[state.trace];
    state.step = Math.min(state.step, selected.steps.length - 1);
    const path = selected.path.slice(0, state.step),
      step = selected.steps[state.step];
    el.tokens.innerHTML = selected.steps
      .map(
        (s, i) =>
          `<button type="button" data-step="${i}" aria-label="Token ${i + 1}, ${escape(s.token)}" aria-pressed="${i === state.step}">${escape(s.token)}</button>`,
      )
      .join("");
    root
      .querySelectorAll("[data-trace]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.trace === state.trace)),
      );
    el.prefix.textContent = displayPath(model, path, code);
    el.detaildist.innerHTML = chart(
      distribution(model, latest.reqA, path, latest.temp),
      distribution(model, latest.reqB, path, latest.temp),
    );
    el.draw.textContent = `Position ${state.step + 1} · Run ${state.trace} drew “${step.token}” at ${percent(step.p)}. Random draw ${step.u.toFixed(3)}. Its natural log probability is ${Math.log(step.p).toFixed(3)}. A log probability of zero means 100% in this model.`;
  }
  function refresh() {
    const temp = Number(el.temp.value),
      seed = Number(el.seed.value) >>> 0,
      windowSize = Number(el.window.value);
    const training = fit(model, Number(el.epochs.value));
    const reqA = prepare(model, el.prompt.value, "", windowSize, training),
      reqB = prepare(
        model,
        el.prompt.value,
        el.context.value,
        windowSize,
        training,
      );
    const A = sample(model, reqA, temp, seed),
      B = sample(model, reqB, temp, seed);
    latest = { A, B, reqA, reqB, temp };
    el.loss.textContent = `Training loss at branching decisions: ${training.before.toFixed(3)} before → ${training.after.toFixed(3)} after ${training.epochs} passes (nats per token). Lower means the model assigned more probability to the training targets. This measures fit on the training set; a fresh evaluation set would test generalization.`;
    const node = training.nodes.get("[]");
    el.weights.innerHTML = node.tokens
      .map((token, i) => {
        const contributions = reqB.active
          .map((w) => [w, node.weights[i][w] || 0])
          .filter(([, v]) => v !== 0);
        const sum = contributions.reduce((x, [, v]) => x + v, node.bias[i]);
        return `<p><code>${escape(token)}</code> · base ${node.bias[i].toFixed(2)} ${contributions.map(([w, v]) => `${v >= 0 ? "+" : "−"} ${Math.abs(v).toFixed(2)} (${escape(w)})`).join(" ")} = ${sum.toFixed(2)}</p>`;
      })
      .join("");
    el.tempOut.textContent = temp.toFixed(1);
    el.windowOut.textContent = windowSize + " tokens";
    el.replyA.textContent = A.row.full;
    el.replyB.textContent = B.row.full;
    const da = distribution(model, reqA, [], temp),
      db = distribution(model, reqB, [], temp);
    el.first.innerHTML = chart(da, db);
    const ppA = da.find((x) => x.token === model.focus).p,
      ppB = db.find((x) => x.token === model.focus).p;
    const delta = (ppB - ppA) * 100;
    el.effect.textContent = `“${model.focus}” moves from ${percent(ppA)} to ${percent(ppB)} (${delta >= 0 ? "+" : ""}${delta.toFixed(1)} percentage points).`;
    root
      .querySelectorAll("[data-preset]")
      .forEach((b) =>
        b.setAttribute(
          "aria-pressed",
          String(model.presets[+b.dataset.preset][1] === el.context.value),
        ),
      );
    action("restore").disabled = state.original === null;
    el.savings.textContent = "";
    if (state.original !== null) {
      const previous = prepare(
        model,
        el.prompt.value,
        state.original,
        windowSize,
        training,
      );
      const previousDist = distribution(model, previous, [], temp);
      const before = split(state.original).length,
        after = split(el.context.value).length;
      const changed = previousDist.some(
        (p, i) => Math.abs(p.p - db[i].p) > 0.000001,
      );
      el.savings.textContent = `Context shrank from ${before} to ${after} lab tokens. The first-token distribution ${changed ? "changed" : "stayed the same"} at this window size. Check whether your shorter brief still states the real-world requirements.`;
    }
    if (code) {
      const ta = runTests(A.row),
        tb = runTests(B.row);
      el.tests.innerHTML = `<div class="ul-tablewrap"><table><caption>A passed ${ta.filter((x) => x.pass).length}/4 · B passed ${tb.filter((x) => x.pass).length}/4</caption><thead><tr><th>Check</th><th>Baseline A</th><th>Context B</th></tr></thead><tbody>${fixtures.map((f, i) => `<tr><th scope="row">${f.label}<small>${escape(JSON.stringify(f.input))}</small></th>${[ta[i], tb[i]].map((t) => `<td><b class="${t.pass ? "ul-pass" : "ul-fail"}">${t.pass ? "Pass" : "Fail"}</b><small>${escape(t.observation)}</small></td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    }
    const recognized = reqB.active.length ? reqB.active.join(", ") : "none";
    el.budget.innerHTML = `<div class="ul-ledger"><span>Input in B <b>${reqB.used} / ${reqB.total} kept</b></span><span>Reply reserve <b>${reqB.reserved} tokens</b></span><span>Removed from start <b>${reqB.dropped} tokens</b></span><span>Recognized words <b>${escape(recognized)}</b></span></div>`;
    el.kept.textContent = [...reqB.retained, ...split(model.prefix)].join(
      " · ",
    );
    renderTrace();
  }
  function stageView(scroll = false) {
    const info = guide[state.stage],
      pos = state.stage;
    el.stagecount.textContent = "Step " + (pos + 1) + " of " + guide.length;
    el.stagehead.textContent = info.title;
    el.stagebody.textContent = info.body;
    el.q.textContent = info.q;
    root
      .querySelectorAll(".ul-track i")
      .forEach((x, i) => x.classList.toggle("ul-filled", i <= pos));
    el.answers.innerHTML = info.answers
      .map(
        (v, i) =>
          `<button type="button" data-answer="${i}" aria-pressed="${i === state.answer}">${escape(v)}</button>`,
      )
      .join("");
    el.feedback.textContent =
      state.answer === null
        ? ""
        : state.answer === info.correct
          ? info.why
          : "Try again. " +
            (pos === 0
              ? "Inspect the context and the first-token chart."
              : pos === 1
                ? "Look at the sampled runs and compare the step controls."
                : pos === 2
                  ? "Compare the wording before and after compaction."
                  : "Consider what evidence you can check.");
    action("back").disabled = pos === 0;
    action("next").disabled =
      !state.solved.has(pos) || (state.completed && pos === guide.length - 1);
    action("next").textContent =
      pos === guide.length - 1
        ? state.completed
          ? "Lab complete"
          : "Finish lab"
        : "Next step";
    if (scroll) root.scrollIntoView({ behavior: "instant", block: "start" });
  }
  function goto(i) {
    state.stage = i;
    state.answer = state.solved.has(i) ? guide[i].correct : null;
    if (i === 1) {
      el.tracePanel.open = true;
      el.settings.open = true;
    }
    if (i === 2) {
      el.settings.open = true;
      el.budgetPanel.open = true;
    }
    stageView(true);
  }
  function click(e) {
    const b = e.target.closest("button");
    if (!b || !root.contains(b)) return;
    if (b.hasAttribute("data-preset")) {
      el.context.value = model.presets[+b.dataset.preset][1];
      state.original = null;
      refresh();
    } else if (b.hasAttribute("data-step")) {
      state.step = +b.dataset.step;
      renderTrace();
      el.tokens
        .querySelector('[aria-pressed="true"]')
        .focus({ preventScroll: true });
    } else if (b.hasAttribute("data-trace")) {
      state.trace = b.dataset.trace;
      state.step = 0;
      renderTrace();
    } else if (b.hasAttribute("data-answer")) {
      state.answer = +b.dataset.answer;
      if (state.answer === guide[state.stage].correct)
        state.solved.add(state.stage);
      stageView();
      el.answers.children[state.answer].focus({ preventScroll: true });
    } else if (b.dataset.act === "back" && state.stage > 0)
      goto(state.stage - 1);
    else if (b.dataset.act === "next" && state.solved.has(state.stage)) {
      if (state.stage < guide.length - 1) goto(state.stage + 1);
      else if (!state.completed) {
        state.completed = true;
        stageView();
        options.onComplete?.();
      }
    } else if (b.dataset.act === "download") {
      const pairs = model.rows.flatMap((row) =>
        row.trainingInputs.map((input) => ({ input, completion: row.full })),
      );
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(pairs, null, 2)], {
          type: "application/json",
        }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download =
        (code ? "coding" : "conversation") + "-training-pairs.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } else if (b.dataset.act === "reseed") {
      el.seed.value = String(
        (Math.imul(Number(el.seed.value) >>> 0, 1664525) + 1013904223) >>> 0,
      );
      refresh();
    } else if (b.dataset.act === "compact") {
      if (state.original === null) state.original = el.context.value;
      el.context.value = compact(latest.reqB.training, el.context.value);
      refresh();
    } else if (b.dataset.act === "restore" && state.original !== null) {
      el.context.value = state.original;
      state.original = null;
      refresh();
    }
  }
  const input = (e) => {
    if (e.target === el.context) state.original = null;
    refresh();
  };
  root.addEventListener("click", click);
  root.addEventListener("input", input);
  refresh();
  stageView();
  return () => {
    root.removeEventListener("click", click);
    root.removeEventListener("input", input);
    root.remove();
  };
}
