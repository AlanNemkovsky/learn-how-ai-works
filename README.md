# Learn How AI Works

[Open the interactive course](https://alannemkovsky.me/learn-how-ai-works/) · [Try the zookeeper experiment](https://alannemkovsky.me/learn-how-ai-works/#/lab/chat/live)

An interactive field guide for someone starting with zero AI background. The opening experiment holds “Where should I go today?” and the answer prefix fixed, then adds “My dad was a zookeeper.” Learners can inspect the next-token distribution before and after the change.

## Run locally

This is a static web app. From this directory, run:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local app](http://127.0.0.1:8000). There is no build step, package installation or API key. Serve the directory over HTTP or HTTPS so that JavaScript modules, worker code and weight downloads have an origin. For GitHub Pages, publish the root of the main branch. Hash-based links work under a repository subpath.

## Guided education plan

| Chapter                             | What you learn                                                                             | What you can demonstrate                                                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Foundations, lessons 1–5            | Models, tokenization, embeddings, attention, and sampling                                  | Predict the direction of a context change, inspect token boundaries, and distinguish the probability of one next token from that of an entire answer. |
| Learning from examples, lessons 6–9 | Parameters, loss, gradient updates, training data, preferences, and evaluation             | Train one weight, change the examples, and check whether an improvement survives a new test.                                                          |
| Inside the hardware, lessons 10–14  | Parallel arithmetic, memory traffic, precision, links, and fixed-function silicon          | Calculate raw weight storage, find a bandwidth crossover, and compare programmable and fixed-model designs.                                           |
| Working with context, lessons 15–20 | Request construction, context windows, compaction, retrieval, prompting, and token budgets | Shorten a real brief while preserving measurable requirements and reserving room for the output.                                                      |

Each lesson includes an analogy, a worked example, an interactive instrument, a knowledge check, a research comparison and primary sources. Choose a medium-specific path to apply the shared lessons to conversation, coding, image, video or audio. Progress is stored on the current browser.

## Five labs

| Lab          | Guided experiment                                                                                       | Model microscope                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Conversation | Train a small next-token predictor. Compare conditional distributions and sample an answer.             | Run GPT-2 or SmolLM2 Instruct on two contexts and inspect each generated token.         |
| Coding       | Train a predictor over a small set of programs, then evaluate the output with four executable fixtures. | Give a pretrained model a contract and inspect its generated function and token scores. |
| Image        | Change the caption, learned scene features and seed. Teach the generator a new cue.                     | A trained neural decoder writes RGB values for a small image.                           |
| Video        | Compare trajectory, camera cues and frame-to-frame consistency at the same timestamp.                   | A time-conditioned neural decoder generates the frames of a small clip.                 |
| Audio        | Compare melodies, timbres, bit depth and prompt length. Listen to both outputs.                         | A trained neural decoder produces a waveform that plays through Web Audio.              |

The language microscope includes four recorded reference runs, plus twelve measured prompt-length comparisons. Their files record model revisions and tokenizer counts. Fresh language inference uses pinned Transformers.js in a browser worker with CPU/WebAssembly. The initial download is about 128 MB for GPT-2 or 137 MB for SmolLM2, plus the tokenizer and runtime. Learners choose when to download. Prompts are processed on the device. The neural media weights are bundled with the app, along with the training script, quantization metadata and held-out error measurements.

GPT-2 is an OpenAI pretrained model released as public weights. Local inference incurs zero hosted API charges. The project has no hosted ChatGPT API credentials or paid inference endpoints. Vendor measurements, hypothetical hardware assumptions, small-model behavior and recorded runs are identified in the relevant experiments.

## Source map

- `app.js`, `tracks.js`, and `glossary.js` provide navigation, study paths, progress and terminology.
- `course.js` and `course-widgets.js` implement the curriculum and its interactive instruments.
- `language.js` implements the local guided text and coding models.
- `live.js`, `live-worker.js`, and `live-spec.js` implement pretrained inference and inspection.
- `media*.js` implement the guided media generators, training examples, renderers and sound playback.
- `neural-media.js`, `training/`, and `assets/neural/` contain the neural media experiments.
- `assets/` includes the measured language traces and locally served fonts with their licenses.

The research index is available from the app footer. The language and media instruments link their underlying papers and model cards.
