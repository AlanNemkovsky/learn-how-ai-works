export const runtimeVersion = "3.8.1";
export const runtimeURL =
  "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js";
export const liveModels = {
  gpt2: {
    name: "GPT-2 · 124M",
    id: "Xenova/gpt2",
    revision: "bf2c7f02e0b826c60d03af341171bde20893da66",
    file: "decoder_model_merged",
    size: "128 MB",
    chat: false,
  },
  smol: {
    name: "SmolLM2 Instruct · 135M",
    id: "onnx-community/SmolLM2-135M-Instruct-ONNX-MHA",
    revision: "5b6682c7c9df18f004bfb7e635cba3f3d98537d8",
    file: "model",
    size: "137 MB",
    chat: true,
  },
};
export const liveDefaults = {
  chat: {
    prompt: "Where should I go today?",
    context: "My dad was a zookeeper.",
    prefix: "You should go to the",
    probe: " zoo",
    maxTokens: 12,
  },
  code: {
    prompt: "Write a JavaScript function that sorts a list of scores.",
    context:
      "Sort the numbers in numeric order. Preserve the input array by returning a copy.",
    prefix: "function sortScores(scores) {\n  return",
    probe: " scores",
    maxTokens: 18,
  },
};
