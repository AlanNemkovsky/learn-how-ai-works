import { liveModels, liveDefaults } from "./live-spec.js";

const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const percentage = (p) =>
  new Intl.NumberFormat("en", {
    style: "percent",
    maximumSignificantDigits: 4,
  }).format(p);
const visibleToken = (text) =>
  text.replaceAll(" ", "␠").replaceAll("\n", "↵").replaceAll("\t", "⇥") || "∅";
const refURL = (key, mode) =>
  new URL("./assets/live-" + key + "-" + mode + ".json", import.meta.url);
function styles() {
  if (document.querySelector("link[data-pretrained-style]")) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = new URL("./live.css", import.meta.url);
  l.dataset.pretrainedStyle = "";
  document.head.append(l);
}
export function mountLive(container, mode = "chat") {
  styles();
  mode = mode === "code" ? "code" : "chat";
  const root = document.createElement("section");
  root.className = "llive";
  container.replaceChildren(root);
  const uid = "pre-" + Math.random().toString(36).slice(2);
  root.innerHTML = `
    <header><span class="ll-kicker">Pretrained model microscope</span><h2>Measure it on a real language model</h2><p>Give both runs the same question and opening words. Add context to B, then inspect the model’s next-token scores and the continuation it actually writes.</p></header>
    <div class="ll-card ll-headline" data-live="headline" hidden></div>
    <div class="ll-card ll-config"><div class="ll-model"><label>Model <select data-live="model"><option value="gpt2">GPT-2 · 124M parameters</option><option value="smol">SmolLM2 Instruct · 135M parameters</option></select></label><small data-live="modelNote"></small></div>
      <div class="ll-form"><label>Shared ${mode === "code" ? "coding task" : "question"}<textarea rows="2" data-live="prompt" maxlength="2400"></textarea></label>
      <label>Extra context for B<textarea rows="2" data-live="context" maxlength="2400"></textarea></label>
      <label>Shared answer opening<textarea rows="2" data-live="prefix" maxlength="800"></textarea></label>
      <div class="ll-short"><label>Token to track<input type="text" data-live="probe" maxlength="60" autocomplete="off" spellcheck="false"></label><label>Output limit<select data-live="maxTokens">${[4, 8, 12, 18, 32, 48].map((n) => `<option value="${n}">${n} tokens</option>`).join("")}</select></label></div></div>
      <p class="ll-note">Keep the leading space in a word like “ zoo”. Tokenizers often encode the space and the word together. To try an open-ended answer, clear the shared opening and choose SmolLM2 Instruct.</p>
      <div class="ll-actions"><button type="button" class="ll-primary" data-act="run"></button><button type="button" data-act="cancel" hidden>Cancel run</button><button type="button" data-act="restore">Load saved example</button></div>
      <p class="ll-note" data-live="consent"></p><div class="ll-status" role="status" aria-live="polite" data-live="status"></div><progress data-live="progress" hidden></progress>
    </div>
    <div data-live="result"></div>
    <details class="ll-card ll-eff" data-live="briefs"><summary>Find the shortest useful context</summary><div data-live="briefBody"></div></details>`;
  const el = Object.fromEntries(
      [...root.querySelectorAll("[data-live]")].map((n) => [n.dataset.live, n]),
    ),
    act = (k) => root.querySelector('[data-act="' + k + '"]');
  let worker,
    loadedKey = null,
    current = null,
    saved = false,
    pending = false,
    disposed = false,
    refVersion = 0,
    traceLane = "B",
    traceStep = 0;
  let briefData, briefRequest;
  const config = () => ({
    model: el.model.value,
    prompt: el.prompt.value,
    context: el.context.value,
    prefix: el.prefix.value,
    probe: el.probe.value,
    maxTokens: +el.maxTokens.value,
  });
  const apply = (cfg) => {
    for (const [key, value] of Object.entries(cfg))
      if (el[key]) el[key].value = value;
  };
  function buttons() {
    const key = el.model.value,
      spec = liveModels[key];
    el.modelNote.textContent = spec.chat
      ? "Instruction-tuned to answer chat requests."
      : "A base language model trained to continue text.";
    act("run").disabled = pending;
    act("run").textContent = pending
      ? "Running comparison…"
      : loadedKey === key
        ? "Run edited comparison"
        : "Download & run locally";
    root.querySelectorAll("[data-brief-index]").forEach((b) => {
      b.disabled = pending;
    });
    act("cancel").hidden = !pending;
    act("restore").disabled = pending;
    root
      .querySelectorAll(".ll-config :is(select,input,textarea)")
      .forEach((n) => {
        n.disabled = pending;
      });
    el.consent.textContent = `Fresh runs use your device. The first run fetches ${spec.size} of model weights plus the tokenizer and inference engine from Hugging Face and jsDelivr. Browser caching can reduce later downloads. Prompts stay on this device and there are no API charges.`;
  }
  function status(message) {
    el.status.textContent = message;
  }
  function stop() {
    worker?.terminate();
    worker = undefined;
    loadedKey = null;
    pending = false;
    el.progress.hidden = true;
    buttons();
  }
  const mismatch = () =>
    current &&
    Object.entries(config()).some(([k, v]) => current.config[k] !== v);
  function render() {
    if (!current) {
      el.result.replaceChildren();
      return;
    }
    const r = current,
      spec = liveModels[r.config.model],
      a = r.A.traces[0],
      b = r.B.traces[0],
      target = a.probe && b.probe;
    const rows = ["A", "B"]
      .map((lane) => {
        const run = r[lane];
        const output =
          run.continuation ||
          (run.generated.length ? "[end of response]" : "[empty response]");
        return `<article><div class="ll-lane">${lane === "A" ? "A · Baseline" : "B · With context"} <span>${run.inputCount} input tokens</span></div><code class="ll-generated"><span>${escape(r.config.prefix)}</span>${escape(output)}</code><small>${run.generated.length} generated tokens · greedy decoding</small></article>`;
      })
      .join("");
    el.headline.hidden = false;
    el.headline.innerHTML = `<div class="ll-result-title"><div><span class="ll-kicker">${saved ? "Saved measurement" : "Fresh local measurement"}</span><h3>${escape(spec.name)}</h3></div><span class="ll-date">${escape(r.created.slice(0, 10))} · Q8</span></div>
      <p data-field="mismatch" class="ll-note"></p>
      ${target ? `<div class="ll-delta"><div><span>Probability of <code>${escape(visibleToken(r.config.probe))}</code></span><strong>${percentage(a.probe.p)} <span>→</span> ${percentage(b.probe.p)}</strong></div><p>Rank ${a.probe.rank.toLocaleString("en")} → ${b.probe.rank.toLocaleString("en")} among ${a.vocabulary.toLocaleString("en")} tokens at the first new position.</p></div>` : `<p class="ll-delta">“${escape(r.config.probe)}” encodes as ${r.A.probeIds.length} tokens with this tokenizer. Track a single token to see its probability and rank. The top candidates below are measured independently.</p>`}
      <p class="ll-note">Both runs share the opening <code>${escape(r.config.prefix || "[empty]")}</code>. Run B adds <strong>${escape(r.config.context.length > 150 ? r.config.context.slice(0, 147) + "…" : r.config.context || "[no context]")}</strong>.</p>`;
    el.result.innerHTML = `<div class="ll-card"><h3>Generated continuations</h3><div class="ll-pair">${rows}</div>
      <p class="ll-note">The lighter text is your supplied opening. Greedy decoding repeatedly selects the most probable next token. A likely continuation can still contain a factual error or incorrect code.</p>
      <details class="ll-disclosure" open><summary>Inspect the token stream</summary><div class="ll-inspector">
      <label>Run <select data-field="lane"><option value="A">A · Baseline</option><option value="B">B · With context</option></select></label>
      <label for="${uid}-position">Generated position <output data-field="posText"></output></label><input id="${uid}-position" type="range" data-field="pos" min="1" step="1">
      <p data-field="before" class="ll-before"></p><div data-field="ranks"></div><p class="ll-note" data-field="probe"></p></div></details>
      <details class="ll-disclosure"><summary>Exact inputs, token IDs &amp; provenance</summary>
      <p>These probabilities use softmax across the entire vocabulary at the selected position. The top five and your queried token retain their original probabilities. Space appears as ␠ and a newline as ↵.</p>
      ${["A", "B"].map((lane) => `<h4>Input ${lane} · ${r[lane].inputCount} tokens</h4><pre>${escape(r[lane].input)}</pre><small>Token IDs</small><pre>${escape(r[lane].ids.join(" "))}</pre>`).join("")}
      <p>${escape(r.runtime)} · ${escape(r.backend)} · ${escape(r.weights)}. Revision <code>${escape(r.revision)}</code>. The bundled example records a real browser run. Fresh results can vary slightly with numerical kernels.</p>
      <p><a href="https://huggingface.co/${spec.id}/tree/${spec.revision}" target="_blank" rel="noopener">Pinned model release</a> · <a href="https://huggingface.co/docs/transformers.js/v3.8.1/index" target="_blank" rel="noopener">Transformers.js documentation</a>${saved ? ` · <a href="${escape(refURL(r.config.model, mode).href)}" download>Download saved measurement</a>` : ""}</p>
      </details></div>`;
    updateMismatch();
    drawTrace();
  }
  function updateMismatch() {
    const n = el.headline.querySelector('[data-field="mismatch"]');
    if (!n) return;
    n.textContent = mismatch()
      ? "The form has changed. The result below belongs to the exact inputs stored with this measurement. Run the comparison to measure your edits."
      : saved
        ? "Recorded in Chrome with these exact settings. You can inspect this example without downloading weights."
        : "Computed in this browser with the settings shown.";
  }
  function drawTrace() {
    if (!current) return;
    const get = (k) => el.result.querySelector('[data-field="' + k + '"]'),
      run = current[traceLane];
    traceStep = Math.min(Math.max(traceStep, 0), run.traces.length - 1);
    const trace = run.traces[traceStep];
    get("lane").value = traceLane;
    get("pos").value = "1";
    get("pos").max = String(run.traces.length);
    get("pos").value = String(traceStep + 1);
    get("posText").textContent = traceStep + 1 + " / " + run.traces.length;
    const drawn = run.traces
      .slice(0, traceStep)
      .map((t) => t.top[0].text)
      .join("");
    get("before").textContent =
      "Answer so far: " + (current.config.prefix + drawn || "[empty]");
    const max = trace.top[0].p;
    get("ranks").innerHTML = trace.top
      .map(
        (t, i) =>
          `<div class="ll-ranked"><span>${i + 1}</span><code>${escape(visibleToken(t.text))}</code><i><b style="width:${t.p * 100}%"></b></i><strong>${percentage(t.p)}</strong></div>`,
      )
      .join("");
    get("probe").textContent = trace.probe
      ? `Tracked token ${visibleToken(trace.probe.text)} · rank ${trace.probe.rank.toLocaleString("en")} · ${percentage(trace.probe.p)} · log probability ${trace.probe.logp.toFixed(3)}. The top token at this position has probability ${percentage(max)}.`
      : "The tracked text contains multiple tokens or is empty.";
  }
  async function restore(reset) {
    const ticket = ++refVersion,
      key = el.model.value;
    try {
      const res = await fetch(refURL(key, mode));
      if (!res.ok) throw Error("Saved measurement unavailable.");
      const result = await res.json();
      if (disposed || ticket !== refVersion || pending) return;
      current = result;
      saved = true;
      traceLane = "B";
      traceStep = 0;
      if (reset) apply(result.config);
      status("");
      buttons();
      render();
    } catch {
      if (!disposed && ticket === refVersion && !pending)
        status(
          "The bundled example could not load. You can still run the model locally.",
        );
    }
  }
  async function showBriefs() {
    if (!el.briefs.open) return;
    if (!briefData) {
      try {
        el.briefBody.textContent = "Loading the measured examples…";
        briefRequest ??= fetch(
          new URL("./assets/efficiency.json", import.meta.url),
        ).then((res) => {
          if (!res.ok) throw Error("Missing measurements");
          return res.json();
        });
        briefData = await briefRequest;
      } catch {
        briefRequest = null;
        if (!disposed)
          el.briefBody.textContent =
            "The saved measurements could not load. Close and reopen this section to retry.";
        return;
      }
    }
    if (disposed) return;
    const sheet = briefData[el.model.value][mode],
      rows = sheet.examples;
    const [long, brief, trimmed] = rows;
    const savedTokens = long.inputCount - brief.inputCount,
      delta = (brief.target.p - long.target.p) * 100;
    const pointFormat = new Intl.NumberFormat("en", {
      maximumSignificantDigits: 3,
    });
    const compare =
      delta === 0
        ? "kept the same tracked probability"
        : (delta > 0 ? "raised" : "lowered") +
          " the tracked probability by " +
          pointFormat.format(Math.abs(delta)) +
          " percentage points";
    const requirements =
      mode === "code"
        ? "ascending numeric order and a fresh array that preserves the original"
        : "an outing to see animals and remember a dad who worked as a zookeeper";
    const readout =
      mode === "chat"
        ? "The wordy and faithful briefs both start their replies with “ zoo”. The over-trimmed reply changes destination. A useful check is whether the suggestion still reflects the stated reason for the outing."
        : el.model.value === "smol"
          ? "The wordy answer copies unique scores and omits sorting. The faithful brief produces a numeric sort that mutates the input. The over-trimmed answer happens to copy and sort correctly. Try [10, 2, 2] and inspect both the returned array and the original to evaluate these behaviors."
          : "All three greedy continuations open with an object literal. Within the output limit, none gives a complete function that returns a sorted copy. Counting saved tokens alone would miss the failed task.";
    el.briefBody.innerHTML = `<p>Try three ways to brief <strong>${escape(liveModels[el.model.value].name)}</strong>. The intended goal is ${requirements}. Every run uses the same question, answer opening, model weights and greedy decoding.</p>
      <div class="ll-eff-config"><div><small>Question</small><code>${escape(sheet.config.prompt)}</code></div><div><small>Answer opening</small><code>${escape(sheet.config.prefix)}</code></div></div>
      <div class="ll-eff-items">${rows
        .map(
          (
            row,
            i,
          ) => `<article><h4>${escape(row.label)}</h4><div class="ll-eff-numbers"><b>${row.inputCount} input tokens</b><span>P(<code>${escape(visibleToken(sheet.config.probe))}</code>) = ${percentage(row.target.p)}</span></div>
      <p class="ll-eff-context">${escape(row.context)}</p><details><summary>Inspect the greedy continuation</summary><pre>${escape(row.continuation || "[end of response]")}</pre></details>
      <button type="button" data-act="brief" data-brief-index="${i}" ${pending ? "disabled" : ""}>Load ${escape(row.label.toLowerCase())} context</button></article>`,
        )
        .join("")}</div>
      <p><strong>Measured tradeoff.</strong> The faithful rewrite saved ${savedTokens} input tokens and ${compare}. The shortest version used ${trimmed.inputCount} tokens and lost ${mode === "code" ? "the instruction to preserve the input array" : "the family connection and the wish to see animals"}.</p>
      <p><strong>Read the result.</strong> ${readout}</p>
      <p class="ll-note">Counts include the full formatted input. The tracked probability measures one next token after the fixed opening. Read the continuations to judge the actual task. These three prompts form a worked example for this model.</p>
      <p class="ll-note">${escape(sheet.created.slice(0, 10))} · Chrome ${escape(sheet.browser)} · ${escape(sheet.runtime)} · Q8 · <a href="${new URL("./assets/efficiency.json", import.meta.url).href}" download>Download all measurements</a></p>`;
  }
  function start() {
    const requested = config();
    if (!requested.prompt.trim()) {
      status("Enter a question or coding task before running.");
      el.prompt.focus();
      return;
    }
    refVersion++;
    pending = true;
    buttons();
    status("Starting the local inference worker…");
    el.progress.hidden = true;
    try {
      if (!worker)
        worker = new Worker(new URL("./live-worker.js", import.meta.url), {
          type: "module",
        });
      worker.onmessage = ({ data }) => {
        if (disposed) return;
        if (data.kind === "progress") {
          el.progress.hidden = false;
          el.progress.max = data.total;
          el.progress.value = data.loaded;
          status(
            "Loading weights · " +
              Math.round((data.loaded / data.total) * 100) +
              "%",
          );
        }
        if (data.kind === "status") {
          el.progress.hidden = true;
          status(data.message);
        }
        if (data.kind === "error") {
          stop();
          status(
            "This run could not finish. " +
              data.message +
              " Check your connection and available browser memory, then retry.",
          );
        }
        if (data.kind === "result") {
          pending = false;
          el.progress.hidden = true;
          loadedKey = requested.model;
          current = data.run;
          saved = false;
          traceLane = "B";
          traceStep = 0;
          status("Both runs finished on this device.");
          buttons();
          render();
        }
      };
      worker.onerror = (e) => {
        if (disposed) return;
        stop();
        status(
          "The local inference worker stopped. " +
            (e.message || "Check your connection and retry."),
        );
      };
      worker.postMessage(requested);
    } catch (e) {
      stop();
      status("This browser could not start local inference. " + e.message);
    }
  }
  function click(e) {
    const button = e.target.closest("button[data-act]");
    if (!button) return;
    if (button.dataset.act === "brief" && briefData && !pending) {
      const sheet = briefData[el.model.value][mode],
        row = sheet.examples[Number(button.dataset.briefIndex)];
      refVersion++;
      apply({ ...sheet.config, context: row.context });
      buttons();
      updateMismatch();
      status(
        row.label +
          " context loaded. Run the comparison to measure it on this device.",
      );
      el.context.focus();
      return;
    }
    if (button.dataset.act === "run") start();
    if (button.dataset.act === "cancel") {
      stop();
      status(
        "Run cancelled. Your last completed measurement is still available.",
      );
    }
    if (button.dataset.act === "restore") restore(true);
  }
  function change(e) {
    const n = e.target;
    if (n === el.model) {
      buttons();
      updateMismatch();
      showBriefs();
      return;
    }
    if (n.dataset.field === "lane") {
      traceLane = n.value;
      traceStep = 0;
      drawTrace();
      return;
    }
    if (n.dataset.field === "pos") {
      traceStep = Number(n.value) - 1;
      drawTrace();
      return;
    }
    if (n.dataset.live) updateMismatch();
  }
  el.briefs.addEventListener("toggle", showBriefs);
  root.addEventListener("click", click);
  root.addEventListener("input", change);
  const startKey = mode === "code" ? "smol" : "gpt2";
  apply({ ...liveDefaults[mode], model: startKey });
  buttons();
  restore(false);
  return () => {
    disposed = true;
    refVersion++;
    worker?.terminate();
    el.briefs.removeEventListener("toggle", showBriefs);
    root.removeEventListener("click", click);
    root.removeEventListener("input", change);
    root.remove();
  };
}
