export const mediaContent = {
  image: {
    heading: "Give the landscape a subject",
    brief: "A mountain landscape.",
    context:
      "I would love to see a little cabin somewhere in the landscape at sunset.",
    lead: "Two views begin with the same landscape and the same seed. Describe one new detail and watch which parts of the second view change.",
    analogy:
      "Think of an art director briefing an illustrator. “Make it beautiful” leaves the composition open. “A cabin at sunset” makes two decisions the illustrator otherwise has to make.",
    presets: [
      ["Sunset cabin", "cabin, sunset"],
      ["Moonlit pines", "pines, night"],
      ["Desert balloon", "dunes, balloon"],
    ],
    vocabulary:
      "Choose terrain (mountains or dunes), light (day, sunset or night), and a subject (open, cabin, pines or balloon). Within each group the last matching term wins. Other words and negation have no effect here.",
    observed:
      "Look at the horizon, the light, then the subject on the near shore. Holding the seed fixed keeps the ridge geometry comparable.",
    inspect:
      "Move the refinement step to zero, then advance it. At zero both views contain identical noise. Each step moves every pixel 26% of its remaining distance toward its target. Reduce context strength to see B move back toward A.",
    inspectHeading: "From noise to an image",
    arithmetic:
      "At step 1, 74% of the initial noise contribution remains. At step 2, 0.74 × 0.74 = 54.76% remains. Each slider position recomputes that result from the same starting noise.",
    practical:
      "On a real image model, hold the model version, seed and dimensions fixed where supported. Change only the subject or light, then try several seeds. One lucky picture gives weak evidence.",
    scope:
      "A small trained model samples a sky color, terrain profile and subject scale from captioned scene measurements. A graphics decoder draws them. In the separate refinement exercise the drawn target is known in advance. A trained diffusion model estimates updates from noisy examples and learned text representations. The step count and strength here belong to this instrument.",
    pipeline: [
      [
        "Prompt conditioning",
        "A text encoder converts a description into numbers that a generator can use. Here the fitted model samples scene features from distributions learned from captioned examples.",
      ],
      [
        "Generate in a latent space",
        "A latent is a compact array of useful numbers. During latent diffusion training, the model sees noisy versions of compressed images and learns to estimate corrections. At generation time, repeated predictions turn initial noise into structure.",
      ],
      [
        "Decode to pixels",
        "A learned decoder expands the final latent into a viewable image. The browser draws this example directly at 480 × 270. A single RGB frame at that size carries 388,800 one-byte color values before compression.",
      ],
    ],
    history:
      "The original DALL·E (2021) predicted discrete image codes in sequence. Latent diffusion (2021–22) moved iterative denoising into a compressed space, reducing the cost of working at full pixel resolution. Classifier-free guidance combines conditioned and unconditioned predictions to steer a sample. Increasing guidance can sacrifice variety. More efficient samplers and better conditioning remain design choices to evaluate for the task.",
    compact:
      "Keep the subject, setting and light. Remove requests that repeat them. The test below checks whether the interpreted scene settings stay identical.",
    question:
      "A caption edit and a new seed produced a redder sunset. Which next test isolates the caption’s contribution?",
    answers: [
      "Keep both versions and pick the best-looking one.",
      "Run both captions with the same seed and generation settings.",
      "Add more adjectives and switch to a new model.",
    ],
    correct: 1,
    why: "Matching the seed removes one source of variation. Repeat the paired comparison with several seeds to see whether the change generalizes.",
    sources: [
      ["DALL·E · 2021", "https://arxiv.org/abs/2102.12092"],
      ["Latent Diffusion · 2021", "https://arxiv.org/abs/2112.10752"],
      ["Classifier-Free Guidance · 2022", "https://arxiv.org/abs/2207.12598"],
    ],
  },
  video: {
    heading: "Direct one four-second shot",
    brief: "A balloon over mountains.",
    context:
      "I want the balloon to drift right across the mountains in the light of sunset.",
    lead: "Place a balloon in a shot. Give the balloon an action, then give the camera its own direction. Play both clips together or inspect a single frame.",
    analogy:
      "Imagine shooting a balloon from a tripod. The balloon can move while the mountain stays still. Turning the camera moves the mountain across the frame too.",
    presets: [
      ["Subject motion", "drift right, sunset"],
      ["Camera motion", "pan left, hover"],
      ["Night ascent", "night, rise"],
    ],
    vocabulary:
      "Choose terrain (mountains or dunes), light (day, sunset or night), and subject (open, cabin, pines or balloon). Balloon actions are hover, drift left, drift right and rise. Camera cues are locked, pan left and pan right. The last match per group wins. Other words and negation have no effect here.",
    observed:
      "Watch the balloon relative to the shore. A pan moves the background. A drift changes the balloon’s position within the scene. “Pan left” moves the scenery to the right in the frame.",
    inspect:
      "Scrub adjacent frames. Lower continuity to introduce independent position errors on the balloon. Advance a few frames and compare the jumps with the intended path. Choose a balloon subject to see this effect.",
    inspectHeading: "Keep the subject across frames",
    arithmetic:
      "Four seconds at 12 frames per second gives 48 frames. Patches in a learned video model can span space and time. For a simple uncompressed patch grid, doubling duration at fixed size doubles the patch count. The cost of processing those patches depends on the architecture.",
    practical:
      "Write the subject, its action, the camera move and the duration. Use a reference frame or shot boundary when a system supports it. Compare first, middle and last frames for identity, camera direction and unexpected cuts.",
    scope:
      "The local model learns distributions of motion tracks and scene features from captioned examples. A graphics decoder draws scenery at the sampled positions. The continuity control adds repeatable position errors. A learned video model can generate appearance and motion jointly. Encoding a real video requires additional compression beyond these frames.",
    pipeline: [
      [
        "A frame is a still image",
        "A clip is a timed series of frames. At 12 frames per second the display changes every 83⅓ milliseconds. You can scrub to any of the 48 frames in this clip.",
      ],
      [
        "Connect across time",
        "A model needs evidence about neighboring moments. A spacetime patch is a small block from several positions and moments of a compressed clip. Attending across those blocks can help preserve appearance while the subject moves.",
      ],
      [
        "Inspect continuity",
        "Temporal coherence means that details change in a plausible way over time. A realistic still can belong to a bad clip. Compare neighboring frames for a position jump, a vanishing object or inconsistent movement.",
      ],
    ],
    history:
      "Imagen Video (2022) combined a base generator with later stages that increased resolution in space and time. OpenAI’s 2024 Sora report described a diffusion transformer trained on compressed spacetime patches across different sizes and durations. Longer coherent motion, reliable interactions and accurate physics remain separate evaluation problems. A convincing clip can still depict an impossible event.",
    compact:
      "Keep the action and the camera instruction distinct. If a cue applies to the whole clip, one clear statement can carry it. The test checks that the interpreted movement and scene stay the same.",
    question:
      "You want to know whether a camera instruction caused a background shift. What should the pair share?",
    answers: [
      "Seed, subject action, duration and all settings except the camera cue.",
      "Only the word “cinematic.”",
      "Camera cue, but different seeds and different subject actions.",
    ],
    correct: 0,
    why: "Holding the subject action and seed fixed lets you attribute the background change to the camera instruction in this instrument.",
    sources: [
      ["Imagen Video · 2022", "https://arxiv.org/abs/2210.02303"],
      [
        "Sora technical report · 2024",
        "https://openai.com/index/video-generation-models-as-world-simulators/",
      ],
    ],
  },
  audio: {
    heading: "Give a melody a different voice",
    brief: "Play a melody.",
    context:
      "For this short melody I would like to hear a bell in a minor scale at 72 BPM.",
    lead: "Start with one sequence of musical choices. Change its tempo, instrument or scale, then compare the sound and its waveform.",
    analogy:
      "Give two musicians the same sheet music. A flute and a bell can play the same note, yet the way the sound starts, resonates and fades tells them apart. That character is timbre.",
    presets: [
      ["Bell study", "bell, minor, 72 BPM"],
      ["Deep pulse", "bass, minor, 90 BPM"],
      ["Bright flute", "flute, major, 144 BPM"],
    ],
    vocabulary:
      "Choose bell, flute or bass, a major or minor scale, and a tempo such as 96 BPM (48–180 supported). BPM means beats per minute. The last matching value in each group wins. Other words and negation have no effect here.",
    observed:
      "Each vertical stroke shows the peak amplitude in a short interval. Listen to the attacks and the decay. Faster tempos fit more note starts into the same four seconds.",
    inspect:
      "Switch between the note sequence and its sound wave. Lower sample precision to 3 bits. Listen again and watch the rounding error change. Pitch codes, sound samples and text tokens represent different things.",
    inspectHeading: "From a sequence to sound",
    arithmetic:
      "Four seconds × 16,000 samples per second = 64,000 mono samples. At 16 bits each, raw packed audio would occupy 128,000 bytes. A lower bit depth gives each sample fewer possible levels. This browser stores the synthesized result in a floating-point playback buffer.",
    practical:
      "Give a music model tempo, instrumentation, mood and duration before adding decorative prose. Compare at the same playback level. For voice, listen separately for word accuracy, timing and naturalness. A short prompt can still request many seconds of audio.",
    scope:
      "The local model learns note transitions and tone-feature distributions from six short melodies and captioned measurements. A synthesizer decodes the sampled features into tones and rounds their amplitudes. The waveform displays those samples. Learned audio codecs compress sound into reusable codes; these note names are a simpler representation of a melody.",
    pipeline: [
      [
        "Condition the piece",
        "A description can steer a learned generator toward musical features. Here a cue conditions the learned tone and scale distributions. The explicit BPM control sets the interval between note starts.",
      ],
      [
        "Represent sound compactly",
        "A codec is an encoder and decoder for sound. EnCodec learns a compact representation and quantizes it into discrete choices. MusicGen predicts streams of these audio codes from text or melody. A code represents a learned sound pattern and can carry more than one instrument or note.",
      ],
      [
        "Reconstruct a waveform",
        "The decoder produces a sequence of pressure-like amplitude values called samples. A loudspeaker converts an electrical signal into changing air pressure. Our instrument synthesizes the samples directly so you can hear the effect of rounding them.",
      ],
    ],
    history:
      "EnCodec (2022) showed a learned codec could preserve much of a waveform’s audible detail at low bitrates. MusicGen (2023) trained a transformer over streams of these compressed codes. AudioLDM (2023) used a different route, guiding latent diffusion with text. Faster synthesis, longer musical structure and more reliable control are separate engineering goals. Listen to the outcome as well as measuring it.",
    compact:
      "Retain the instrument, tempo and scale. The test checks whether your shorter wording gives identical synthesis settings. A real model can also respond to phrasing and word order.",
    question:
      "Two prompts produce the same four-second take here. What did shortening the prompt reduce?",
    answers: [
      "The number of waveform samples in the take.",
      "The sample rate used by the speaker.",
      "The amount of text input while preserving the requested sound.",
    ],
    correct: 2,
    why: "At the same duration and sample rate, the take still uses 64,000 samples. Prompt length, output length and audio representation have separate costs.",
    sources: [
      ["EnCodec · 2022", "https://arxiv.org/abs/2210.13438"],
      ["MusicGen · 2023", "https://arxiv.org/abs/2306.05284"],
      ["AudioLDM · 2023", "https://arxiv.org/abs/2301.12503"],
    ],
  },
};
