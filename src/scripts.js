export const FEED_SCRIPTS = [
  [
    { setup: "i wasn't hungry.", punch: "that was a lie." },
    { setup: "gone in two seconds.", punch: "i regret nothing." },
    { setup: "one fish?", punch: "c'mon, we had a deal." },
  ],
  [
    { setup: "looked kinda sus...", punch: "okay fine, it slaps." },
    { setup: "a free fish?", punch: "passed the vibe check." },
    { setup: "hmm, not bad.", punch: "you're my favorite human now." },
  ],
  [
    { setup: "too sleepy rn.", punch: "saving this for 3am." },
    { setup: "hands off.", punch: "it's for my night shift." },
    { setup: "leaving it by the mug.", punch: "you may go now." },
  ],
];

export const PET_SCRIPTS = [
  [
    { setup: "yeah, right there.", punch: "this is your full-time job now." },
    { setup: "human interaction?", punch: "...acceptable." },
    { setup: "oh no.", punch: "i'm getting attached." },
  ],
  [
    { setup: "i was trying to look mysterious.", punch: "don't tell the street cats." },
    { setup: "my dignity?", punch: "yeah, it left the room." },
    { setup: "that's the spot.", punch: "premium purring unlocked." },
  ],
  [
    { setup: "stop.", punch: "actually, don't." },
    { setup: "solid pets.", punch: "i'll remember this. probably." },
    { setup: "alright, five more minutes...", punch: "and i'm out." },
  ],
];

let lastFeedStory = -1;
let lastPetStory = -1;
const lastLineByKey = {};

function pickNonRepeating(count, prev) {
  let idx = Math.floor(Math.random() * count);
  if (idx === prev) idx = (idx + 1) % count;
  return idx;
}

export function pickStoryAndScript(mode) {
  const scripts = mode === "feed" ? FEED_SCRIPTS : PET_SCRIPTS;
  const prevStory = mode === "feed" ? lastFeedStory : lastPetStory;
  const story = pickNonRepeating(scripts.length, prevStory);

  if (mode === "feed") lastFeedStory = story;
  else lastPetStory = story;

  const lines = scripts[story];
  const key = `${mode}_${story}`;
  const lineIdx = pickNonRepeating(lines.length, lastLineByKey[key] ?? -1);
  lastLineByKey[key] = lineIdx;

  return { story, script: lines[lineIdx] };
}
