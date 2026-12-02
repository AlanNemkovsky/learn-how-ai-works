import { liveModels, runtimeURL, runtimeVersion } from "./live-spec.js";

let library,
  loadedModel,
  tokenizer,
  activeKey,
  busy = false;
const send = (kind, data) => self.postMessage({ kind, ...data });
async function load(key) {
  if (activeKey === key) return;
  const spec = liveModels[key];
  if (!spec) throw Error("Choose an available model.");
  if (!library) {
    send("status", { message: "Loading the pinned browser inference engine…" });
    library = await import(runtimeURL);
    library.env.allowLocalModels = false;
    // A single WASM thread also works on static hosts without cross-origin isolation.
    library.env.backends.onnx.wasm.numThreads = 1;
    library.env.backends.onnx.wasm.proxy = false;
  }
  if (loadedModel) {
    await loadedModel.dispose();
    loadedModel = undefined;
    tokenizer = undefined;
    activeKey = undefined;
  }
  const progress = (event) => {
    if (
      event.status === "progress" &&
      event.total &&
      event.file.endsWith(".onnx")
    )
      send("progress", {
        file: event.file,
        loaded: event.loaded,
        total: event.total,
      });
    if (event.status === "done" && event.file.endsWith(".onnx"))
      send("status", { message: "Preparing model weights for inference…" });
  };
  const options = { revision: spec.revision, progress_callback: progress };
  tokenizer = await library.AutoTokenizer.from_pretrained(spec.id, options);
  loadedModel = await library.AutoModelForCausalLM.from_pretrained(spec.id, {
    ...options,
    model_file_name: spec.file,
    dtype: "q8",
    device: "wasm",
  });
  activeKey = key;
}
function renderInput(spec, config, context) {
  const user = (context ? context + "\n\n" : "") + config.prompt;
  if (spec.chat)
    return (
      tokenizer.apply_chat_template([{ role: "user", content: user }], {
        tokenize: false,
        add_generation_prompt: true,
      }) + config.prefix
    );
  return (
    (context ? context + "\n\n" : "") +
    "Question: " +
    config.prompt +
    "\nAnswer: " +
    config.prefix
  );
}
function decode(ids) {
  return tokenizer.decode(ids, {
    skip_special_tokens: false,
    clean_up_tokenization_spaces: false,
  });
}
function readDistribution(logits, probeId) {
  const values = logits.data,
    top = [],
    winner = { id: 0, value: -Infinity };
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    if (value > winner.value) {
      winner.id = i;
      winner.value = value;
    }
    if (top.length === 5 && value <= top[4].value) continue;
    let j = top.findIndex((x) => value > x.value);
    if (j === -1) j = top.length;
    top.splice(j, 0, { id: i, value });
    if (top.length > 5) top.pop();
  }
  let sum = 0,
    rank = 1;
  for (const value of values) {
    sum += Math.exp(value - winner.value);
    if (probeId !== null && value > values[probeId]) rank++;
  }
  const report = (id) => {
    const logp = values[id] - winner.value - Math.log(sum);
    return { id, text: decode([id]), p: Math.exp(logp), logp };
  };
  return {
    vocabulary: values.length,
    top: top.map((x) => report(x.id)),
    probe: probeId === null ? null : { ...report(probeId), rank },
  };
}
async function infer(config, context, lane) {
  const spec = liveModels[config.model],
    input = renderInput(spec, config, context);
  const encoded = tokenizer(input, { add_special_tokens: false });
  const ids = Array.from(encoded.input_ids.data, Number),
    probeIds = tokenizer.encode(config.probe, { add_special_tokens: false });
  if (ids.length > 320)
    throw Error(
      "This browser exercise supports up to 320 input tokens per run. Shorten the prompt or context and try again.",
    );
  const traces = [];
  const observers = new library.LogitsProcessorList();
  observers.push((_ids, logits) => {
    traces.push(
      readDistribution(
        logits,
        probeIds.length === 1 ? Number(probeIds[0]) : null,
      ),
    );
    send("status", {
      message:
        "Computing " +
        lane +
        " · token " +
        traces.length +
        " of " +
        config.maxTokens +
        "…",
    });
    return logits;
  });
  const output = await loadedModel.generate({
    ...encoded,
    max_new_tokens: config.maxTokens,
    do_sample: false,
    num_beams: 1,
    repetition_penalty: 1,
    logits_processor: observers,
  });
  const generated = Array.from(output.data.slice(ids.length), Number);
  const text = tokenizer.decode(generated, {
    skip_special_tokens: true,
    clean_up_tokenization_spaces: false,
  });
  return {
    input,
    ids,
    probeIds: Array.from(probeIds, Number),
    inputCount: ids.length,
    generated,
    continuation: text,
    traces,
  };
}
self.onmessage = async ({ data }) => {
  if (busy) return;
  busy = true;
  try {
    const config = {
      ...data,
      maxTokens: Math.min(
        48,
        Math.max(1, Math.round(Number(data.maxTokens) || 12)),
      ),
    };
    await load(config.model);
    const started = performance.now();
    const A = await infer(config, "", "A");
    const B = await infer(config, config.context, "B");
    const spec = liveModels[config.model];
    send("result", {
      run: {
        schema: 1,
        created: new Date().toISOString(),
        config,
        model: spec.id,
        revision: spec.revision,
        weights: "onnx/" + spec.file + "_quantized.onnx",
        runtime: "Transformers.js " + runtimeVersion,
        backend: "ONNX Runtime Web · CPU/WASM, one thread",
        precision: "q8",
        selection: "greedy",
        elapsedMs: Math.round(performance.now() - started),
        A,
        B,
      },
    });
  } catch (e) {
    send("error", { message: String(e?.message || e) });
  } finally {
    busy = false;
  }
};
