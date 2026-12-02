// Each term points to a lesson or instrument where the learner can test it.
export const glossary = [
  [
    "AI model",
    "A calculation that uses patterns learned from examples to transform an input into a prediction.",
    "patterns",
  ],
  [
    "Inference",
    "Using the settings a model has already learned to produce an output for a new input.",
    "patterns",
  ],
  [
    "Training",
    "Changing model settings to reduce the gap between predictions and training targets.",
    "gradient",
  ],
  [
    "Parameter / weight",
    "A stored number that controls how strongly a signal changes another signal.",
    "gradient",
  ],
  [
    "Token",
    "An entry in a tokenizer’s vocabulary. A token may represent a whole word, part of a word, or punctuation.",
    "tokens",
  ],
  [
    "Tokenizer",
    "The software that maps text to numbered pieces and back. Different tokenizers can give the same sentence different lengths.",
    "tokens",
  ],
  [
    "Embedding",
    "A learned list of numbers representing a token or another input. Similar uses can produce related directions in this space.",
    "vectors",
  ],
  [
    "Vector / tensor",
    "A vector is a list of numbers. A tensor can hold a list, a grid, or a higher-dimensional array such as a batch of video clips.",
    "vectors",
  ],
  [
    "Neural network",
    "A series of learned calculations. Each layer transforms the previous layer’s output.",
    "vectors",
  ],
  [
    "Attention",
    "A calculation that mixes information across positions according to learned compatibility scores.",
    "attention",
  ],
  [
    "Query, key and value",
    "The query describes what a position is looking for. Keys provide a match score and values carry the information mixed into the result.",
    "attention",
  ],
  [
    "Transformer",
    "A network that repeatedly mixes information between positions using attention and transforms the result at each position.",
    "attention",
  ],
  [
    "Causal mask",
    "A rule that prevents an output position from looking ahead at future answer tokens during prediction.",
    "attention",
  ],
  [
    "Logit / softmax",
    "A logit is a raw score. Softmax turns a set of scores into probabilities that sum to one.",
    "sampling",
  ],
  [
    "Log probability",
    "The logarithm of a probability. An API may return this number for a token. Raising e to that value recovers its probability.",
    "sampling",
  ],
  [
    "Temperature",
    "A divisor applied to logits before sampling. Higher values spread probability more evenly across choices.",
    "sampling",
  ],
  [
    "Top-p sampling",
    "Keep the smallest set of high-probability tokens whose cumulative probability reaches p, then sample within that set.",
    "sampling",
  ],
  [
    "Seed",
    "A starting number for a pseudorandom generator. Reusing it can hold initial noise or sampling draws steady in a controlled experiment.",
    "lab/image",
  ],
  [
    "Autoregressive",
    "Generating one piece at a time and adding each result to the input used for the next prediction.",
    "lab/chat",
  ],
  [
    "Loss / gradient",
    "Loss measures prediction error. A gradient gives a direction and rate of change for that loss as a parameter changes.",
    "gradient",
  ],
  [
    "Backpropagation",
    "Working backward through a computation to calculate how each learned parameter contributed to the loss gradient.",
    "gradient",
  ],
  [
    "Epoch / batch",
    "An epoch is one pass through the training set. A batch is the group of examples used to calculate one update.",
    "gradient",
  ],
  [
    "Pretraining",
    "The initial stage in which a model learns broad regularities from a large collection of examples.",
    "data",
  ],
  [
    "Holdout / evaluation",
    "Examples set aside to measure whether a model can apply what it learned to cases it did not train on.",
    "evaluation",
  ],
  [
    "Overfitting",
    "Improving on remembered examples while performing poorly on fresh ones.",
    "data",
  ],
  [
    "Fine-tuning",
    "Additional training that changes some or all parameters for a task or behavior.",
    "preferences",
  ],
  [
    "RLHF",
    "Reinforcement learning from human feedback. Human preferences help build a reward signal that guides later training.",
    "preferences",
  ],
  [
    "Distillation",
    "Training a smaller student model to imitate signals from a teacher. The student can become cheaper to run.",
    "preferences",
  ],
  [
    "CPU / GPU / TPU",
    "A CPU handles varied instructions. A GPU groups many similar operations. A TPU specializes in the array arithmetic used by neural networks.",
    "parallel",
  ],
  [
    "Bandwidth / latency",
    "Bandwidth is the amount transferred per second. Latency is the time until a particular result arrives.",
    "memory",
  ],
  [
    "VRAM / HBM",
    "VRAM is accelerator memory. High-bandwidth memory, or HBM, stacks memory dies near a processor for wide, fast data transfers.",
    "memory",
  ],
  [
    "KV cache",
    "Stored attention keys and values from earlier positions that a decoder can reuse as it generates new tokens.",
    "memory",
  ],
  [
    "Quantization",
    "Representing numbers using a smaller set of possible values. It trades precision for lower storage or compute costs.",
    "quantization",
  ],
  [
    "Bit / byte",
    "A bit stores one binary choice. Eight bits make a byte. Four bits can identify sixteen possible codes.",
    "quantization",
  ],
  [
    "Silicon photonics",
    "Components made on silicon that guide or modulate light to carry information. They can connect electronic computing devices.",
    "interconnect",
  ],
  [
    "MPU",
    "MPU can mean microprocessor unit. Check a manufacturer’s description to learn which operations or model weights are physically fixed on a particular chip.",
    "silicon",
  ],
  [
    "ASIC",
    "An application-specific integrated circuit designed for a particular kind of workload. Some designs also fix one particular model’s weights.",
    "silicon",
  ],
  [
    "Mixture of experts",
    "A network that routes each input through a subset of specialized blocks. Total stored parameters can exceed the parameters used for one token.",
    "silicon",
  ],
  [
    "API",
    "A software interface that lets an application submit a request and receive a result from another program.",
    "request",
  ],
  [
    "Context window",
    "The finite token budget a model can use for a request, including the input and room for output under that model’s rules.",
    "window",
  ],
  [
    "Compaction",
    "Replacing old context with a shorter representation. A useful handoff preserves requirements, decisions, exceptions and unfinished work.",
    "compaction",
  ],
  [
    "Retrieval / RAG",
    "Selecting relevant records and including them in the model’s input so it can answer using that evidence.",
    "retrieval",
  ],
  [
    "Few-shot prompting",
    "Showing a few input and output examples in the request to demonstrate the desired transformation.",
    "prompting",
  ],
  [
    "Prompt caching",
    "Reusing computation for a matching input prefix. Cached text still occupies context space.",
    "efficiency",
  ],
  [
    "Hallucination",
    "A plausible-sounding output that is unsupported or false. A likely next token can still lead to a wrong answer.",
    "evaluation",
  ],
  [
    "Conditioning",
    "Information supplied to steer generation, such as a caption, reference image, melody, or earlier video frames.",
    "lab/image",
  ],
  [
    "Latent space",
    "A compact representation of features from which a decoder can produce a larger output such as an image or sound.",
    "lab/image",
  ],
  [
    "Diffusion",
    "A family of methods that learn how to reverse a noise process. Generation uses learned updates to turn a noisy starting point into a sample.",
    "lab/image",
  ],
  [
    "Temporal consistency",
    "Agreement across video frames about which objects exist, where they are, and how they change.",
    "lab/video",
  ],
  [
    "Frame rate",
    "The number of images displayed per second. At fixed duration, a higher frame rate requires more output frames.",
    "lab/video",
  ],
  [
    "Waveform / sample rate",
    "A waveform gives signal amplitude over time. Sample rate counts how many amplitude measurements represent one second.",
    "lab/audio",
  ],
  [
    "Timbre / envelope",
    "Timbre is a sound’s characteristic tone color. Its envelope describes how its loudness rises and falls.",
    "lab/audio",
  ],
  [
    "Codec",
    "A paired encoder and decoder that compress and reconstruct a signal. A neural audio codec can represent sound with sequences of learned codes.",
    "lab/audio",
  ],
];
