// Each track applies the shared progression to a different output and ends in a measured task.
export const tracks = {
  chat: {
    name: "Conversation",
    intent:
      "Explain why the same question can lead to a different destination.",
    briefs: [
      [
        "Keep the question fixed.",
        "Use “Where should I go today?” in both runs. Change only the family detail. A tourist desk hearing about a zookeeper has a clue about an outing, but the clue does not prove what the visitor wants.",
      ],
      [
        "Follow a single decision.",
        "Hold the answer opening “You should go to the” fixed. Measure the token with its leading space, “ zoo”. A probability at a different answer position answers a different question.",
      ],
      [
        "Look for a learned association.",
        "In the guided experiment, inspect the training examples. Compare the model before and after additional training passes. More training can strengthen a pattern that also fails on a new visitor.",
      ],
      [
        "Check cost and capacity.",
        "Compare the input-token counts with and without the extra sentence. Each extra piece in the input must fit in memory alongside the model and the reply.",
      ],
      [
        "Keep the decisive fact.",
        "Compare a long family story with “My dad was a zookeeper.” Preserve the actual task. Test whether shortening the context preserves the next-token shift.",
      ],
    ],
  },
  code: {
    name: "Coding",
    intent:
      "Produce a numeric sort that preserves the caller’s array, then prove it with tests.",
    briefs: [
      [
        "State the contract.",
        "“Sort scores” leaves two questions open. Should 10 follow 2? May the original array change? These are separate requirements that deserve separate tests.",
      ],
      [
        "Inspect the branch.",
        "Compare the next-token choices after the same code prefix. A copied array and an in-place sort can both look plausible. Inspect the completed program before judging the first token.",
      ],
      [
        "Grade the behavior.",
        "Run the four fixtures in the coding lab. The original array after the call is evidence about mutation. An output-only check misses this bug.",
      ],
      [
        "Budget for the repository.",
        "The model needs space for the relevant function, the failing example and its reply. Repeating a whole file can crowd out a three-line caller that establishes the contract.",
      ],
      [
        "Use the smallest reproducing case.",
        "Try “Sort ascending numerically. Return a new array. Input [10,2] gives [2,10].” Test both requirements after removing one sentence.",
      ],
    ],
  },
  image: {
    name: "Image",
    intent:
      "Control what appears in a landscape while preserving unrelated details.",
    briefs: [
      [
        "Describe something visible.",
        "Start with a landscape. Keep the seed fixed and add a cabin at sunset. Decide before looking which facts you should be able to point to in the two images.",
      ],
      [
        "Watch conditioning.",
        "A caption can steer features such as a subject or palette. In the guided generator, inspect the learned feature distribution before the renderer draws it.",
      ],
      [
        "Teach a cue.",
        "Pair a new word with a visual feature in the inspector. Watch how more observations change its probability. Check whether the cue also changes a feature you meant to preserve.",
      ],
      [
        "Count the output.",
        "A 512 × 512 RGB picture has 786,432 channel values. The neural microscope predicts a much smaller grid that can be enlarged on screen. Compare visible detail with the work to produce it.",
      ],
      [
        "Keep the composition brief.",
        "Preserve subject, setting, and light. Compare “a cabin at sunset” with a wordier version at the same seed. Remove the subject and check what disappears.",
      ],
    ],
  },
  video: {
    name: "Video",
    intent:
      "Keep an object recognizable while controlling where it moves over time.",
    briefs: [
      [
        "Specify a change over time.",
        "A picture can show where a subject is. A motion prompt can also specify where it starts, which way it goes and what the camera does.",
      ],
      [
        "Compare the same instant.",
        "Scrub both clips to the same time. Separate movement of the object from movement of the entire frame, just as you would align two camera takes before editing.",
      ],
      [
        "Inspect the learned motion.",
        "In the video lab, check which motion features the examples associate with your words. Test a new training cue, then ask whether motion still follows the same path.",
      ],
      [
        "Count the frames.",
        "Two seconds at 12 frames per second require 24 frames. Doubling the duration doubles that count. Compare frame positions as well as the playback to see the work hidden by motion.",
      ],
      [
        "Keep the continuity rules.",
        "Compare a long shot description with a short brief that retains subject, direction and camera behavior. Check the beginning, middle and end of the clip.",
      ],
    ],
  },
  audio: {
    name: "Audio",
    intent:
      "Hear how timbre and timing change while a musical idea stays recognizable.",
    briefs: [
      [
        "Describe what you hear.",
        "Start with one musical phrase. Change an instrument cue while holding the seed fixed. Listen for tone color and watch whether the note pattern also changed.",
      ],
      [
        "Read a signal.",
        "A waveform traces amplitude over time. A repeating cycle relates to pitch. Change the sound and compare its shape as well as what you hear.",
      ],
      [
        "Learn from examples.",
        "Inspect which training captions the sound model associates with a source or envelope. Teach it a new cue and listen to its fitted result.",
      ],
      [
        "Count the samples.",
        "One second of mono sound at 16,000 samples per second contains 16,000 values. Storing every value at 16 bits takes 32,000 bytes before file headers.",
      ],
      [
        "Name the audible constraints.",
        "Retain tone, rhythm and any required instrument. Remove an adjective, replay both versions and check the audible target before accepting the shorter brief.",
      ],
    ],
  },
};
export function trackBrief(mode, index) {
  const t = tracks[mode];
  return t?.briefs[
    index < 2 ? 0 : index < 5 ? 1 : index < 9 ? 2 : index < 14 ? 3 : 4
  ];
}
