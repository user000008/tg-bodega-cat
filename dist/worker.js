const INNER_W = 28;
const INNER_H = 10;
const MIN_FRAME_MS = 2800;
const LOCK_TTL_SEC = 30;
const LOCK_CACHE_KEY = "https://cat-anim-lock.internal/state";

const STARS = [
  { x: 2, y: 0 },
  { x: 13, y: 0 },
  { x: 7, y: 1 },
  { x: 18, y: 1 },
  { x: 3, y: 2 },
];

const FEED_SCRIPTS = [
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

const PET_SCRIPTS = [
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

const BUTTONS = {
  inline_keyboard: [
    [
      { text: "🐟", callback_data: "feed" },
      { text: "♡", callback_data: "pet" },
    ],
  ],
};

let memoryBusyUntil = 0;
let memoryBusyMode = null;
let lastFeedStory = -1;
let lastPetStory = -1;
const lastLineByKey = {};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function escapeHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function formatSafeName(rawName) {
  if (!rawName || typeof rawName !== "string") return "friend";
  const cleaned = rawName
    .replace(/[\r\n\t\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "friend";
  const chars = Array.from(cleaned);
  const trimmed =
    chars.length > 16 ? chars.slice(0, 16).join("").trim() + "…" : cleaned;
  return escapeHtml(trimmed);
}

function pickNonRepeating(count, prev) {
  let idx = Math.floor(Math.random() * count);
  if (idx === prev) idx = (idx + 1) % count;
  return idx;
}

function pickStoryAndScript(mode) {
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

function createCanvas() {
  const grid = Array.from({ length: INNER_H }, () => Array(INNER_W).fill(" "));
  function put(x, y, ch) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= INNER_W || iy < 0 || iy >= INNER_H) return;
    grid[iy][ix] = ch;
  }
  function putStr(x, y, str, transparentSpace = true) {
    const iy = Math.round(y);
    if (iy < 0 || iy >= INNER_H) return;
    const startX = Math.round(x);
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (transparentSpace && ch === " ") continue;
      const ix = startX + i;
      if (ix >= 0 && ix < INNER_W) grid[iy][ix] = ch;
    }
  }
  function toString() {
    const border = "+" + "-".repeat(INNER_W) + "+";
    const body = grid.map((row) => "|" + row.join("") + "|");
    return [border, ...body, border].join("\n");
  }
  return { put, putStr, toString };
}

function drawBase(canvas, frame) {
  canvas.putStr(0, INNER_H - 1, "=".repeat(INNER_W), false);
  for (let i = 0; i < STARS.length; i++) {
    const s = STARS[i];
    canvas.put(s.x, s.y, (frame + i) % 3 === 0 ? "*" : ".");
  }
  canvas.putStr(24, 0, ".-", true);
  canvas.putStr(23, 1, "(", true);
  canvas.putStr(24, 2, "'-", true);
  if (frame % 2 === 0) {
    canvas.put(23, 5, ")");
    canvas.put(22, 6, "(");
  } else {
    canvas.put(22, 5, "(");
    canvas.put(23, 6, ")");
  }
  canvas.putStr(21, 7, "|~~~|)", false);
  canvas.putStr(21, 8, "|___|", false);
  canvas.putStr(5, 5, "/\\_/\\", false);
  canvas.putStr(4, 7, "/     \\", false);
  canvas.putStr(4, 8, '(")_(")', false);
  const tail = frame % 4;
  if (tail === 0) {
    canvas.put(13, 6, "(");
    canvas.put(13, 7, ")");
    canvas.putStr(11, 8, "_/", true);
  } else if (tail === 1 || tail === 3) {
    canvas.put(14, 6, ")");
    canvas.put(13, 7, "(");
    canvas.putStr(11, 8, "_/", true);
  } else {
    canvas.put(14, 6, "(");
    canvas.put(14, 7, ")");
    canvas.putStr(11, 8, "__/", true);
  }
}

function formatCatHtml(boxText, captionHtml = "") {
  const codeBlock = `<code>${escapeHtml(boxText)}</code>`;
  return captionHtml ? `${codeBlock}\n\n${captionHtml}` : codeBlock;
}

function renderSleepHtml() {
  const canvas = createCanvas();
  drawBase(canvas, 0);
  canvas.putStr(4, 6, "( -.- )", false);
  canvas.putStr(12, 2, "zZz", true);
  return formatCatHtml(canvas.toString());
}

function buildCaption(step, script, safeName) {
  if (step === 0) return `<i>${escapeHtml(script.setup)}</i>`;
  if (step === 1) {
    return `<i>${escapeHtml(script.setup)}</i> <tg-spoiler>${escapeHtml(script.punch)}</tg-spoiler>`;
  }
  return `<i>— thanks, ${safeName}</i>`;
}

function renderFeedHtml(story, step, script, safeName) {
  const canvas = createCanvas();
  drawBase(canvas, step + 1);
  if (story === 0) {
    if (step === 0) {
      canvas.putStr(4, 6, "( o.o )", false);
      canvas.putStr(16, 8, "><>", false);
      canvas.putStr(10, 4, "umm...", true);
    } else if (step === 1) {
      canvas.putStr(4, 6, "( ^w^ )", false);
      canvas.putStr(15, 8, ">-|-<", false);
      canvas.putStr(11, 3, "hmm~", true);
    } else {
      canvas.putStr(4, 6, "( -w- )", false);
      canvas.putStr(15, 8, ">-|-<", false);
      canvas.put(10, 4, "z");
    }
  } else if (story === 1) {
    if (step === 0) {
      canvas.putStr(4, 6, "( -.o )", false);
      canvas.putStr(16, 8, "><>", false);
      canvas.put(11, 4, "?");
    } else if (step === 1) {
      canvas.putStr(4, 6, "( ^.^ )", false);
      canvas.putStr(11, 3, "hmm~", true);
    } else {
      canvas.putStr(4, 6, "( -o- )", false);
      canvas.put(10, 4, "z");
    }
  } else {
    if (step === 0) {
      canvas.putStr(4, 6, "( o.o )", false);
      canvas.putStr(15, 8, "><>", false);
      canvas.put(11, 4, "!");
    } else if (step === 1) {
      canvas.putStr(4, 6, "( -w- )", false);
      canvas.putStr(17, 8, "><>", false);
      canvas.putStr(10, 4, "later~", true);
    } else {
      canvas.putStr(4, 6, "( -.- )", false);
      canvas.putStr(17, 8, "><>", false);
      canvas.put(10, 4, "z");
    }
  }
  return formatCatHtml(canvas.toString(), buildCaption(step, script, safeName));
}

function renderPetHtml(story, step, script, safeName) {
  const canvas = createCanvas();
  drawBase(canvas, step + 1);
  if (step === 0) {
    if (story === 0) {
      canvas.putStr(4, 6, "( ^.^ )", false);
      canvas.put(11, 4, "♡");
    } else if (story === 1) {
      canvas.putStr(4, 6, "(*^.^*)".slice(0, 7), false);
      canvas.putStr(10, 4, "purr", true);
    } else {
      canvas.putStr(4, 6, "( ^w^ )", false);
      canvas.put(11, 4, "♡");
    }
  } else if (step === 1) {
    canvas.putStr(4, 6, "( ♡.♡ )", false);
    if (story === 0) {
      canvas.put(11, 4, "♡");
      canvas.put(13, 2, "♡");
    } else if (story === 1) {
      canvas.put(10, 4, "♡");
      canvas.put(12, 3, "·");
    } else {
      canvas.put(12, 4, "♡");
      canvas.put(10, 3, "♡");
    }
  } else {
    if (story === 0) canvas.putStr(4, 6, "( -w- )", false);
    else if (story === 1) canvas.putStr(4, 6, "(*-.-*)", false);
    else canvas.putStr(4, 6, "( -o- )", false);
    canvas.put(10, 4, "z");
  }
  return formatCatHtml(canvas.toString(), buildCaption(step, script, safeName));
}

async function getActiveLockMode() {
  if (Date.now() < memoryBusyUntil && memoryBusyMode) return memoryBusyMode;
  try {
    const cached = await caches.default.match(LOCK_CACHE_KEY);
    if (cached) {
      const mode = await cached.text();
      if (mode === "feed" || mode === "pet") return mode;
    }
  } catch (_) {}
  return null;
}

async function acquireLock(mode) {
  memoryBusyMode = mode;
  memoryBusyUntil = Date.now() + LOCK_TTL_SEC * 1000;
  try {
    await caches.default.put(
      LOCK_CACHE_KEY,
      new Response(mode, {
        headers: { "Cache-Control": `public, max-age=${LOCK_TTL_SEC}` },
      })
    );
  } catch (_) {}
}

async function releaseLock() {
  memoryBusyUntil = 0;
  memoryBusyMode = null;
  try {
    await caches.default.delete(LOCK_CACHE_KEY);
  } catch (_) {}
}

async function tgApi(token, method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

async function editCatHtml(env, htmlText) {
  return tgApi(env.BOT_TOKEN, "editMessageText", {
    chat_id: env.CHANNEL_ID,
    message_id: Number(env.MESSAGE_ID),
    text: htmlText,
    parse_mode: "HTML",
    reply_markup: BUTTONS,
  });
}

async function runInteraction(env, mode, safeName) {
  const { story, script } = pickStoryAndScript(mode);
  const renderStep = (step) =>
    mode === "feed"
      ? renderFeedHtml(story, step, script, safeName)
      : renderPetHtml(story, step, script, safeName);
  try {
    const t0 = Date.now();
    await editCatHtml(env, renderStep(0));
    const wait0 = MIN_FRAME_MS - (Date.now() - t0);
    if (wait0 > 0) await sleep(wait0);

    const t1 = Date.now();
    await editCatHtml(env, renderStep(1));
    const wait1 = MIN_FRAME_MS - (Date.now() - t1);
    if (wait1 > 0) await sleep(wait1);

    const t2 = Date.now();
    await editCatHtml(env, renderStep(2));
    const wait2 = MIN_FRAME_MS - (Date.now() - t2);
    if (wait2 > 0) await sleep(wait2);

    await editCatHtml(env, renderSleepHtml());
  } finally {
    await releaseLock();
  }
}

export default {
  async scheduled() {},
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/setup") {
      const wh = await tgApi(env.BOT_TOKEN, "setWebhook", {
        url: `${url.origin}/webhook`,
        allowed_updates: ["callback_query"],
        drop_pending_updates: true,
      });
      const edit = await editCatHtml(env, renderSleepHtml());
      return Response.json({ ok: true, webhook: wh, message: edit });
    }
    if (url.pathname === "/webhook" && request.method === "POST") {
      const update = await request.json().catch(() => null);
      const cb = update?.callback_query;
      if (!cb) return new Response("OK");
      const action = cb.data;
      if (action !== "feed" && action !== "pet") {
        ctx.waitUntil(tgApi(env.BOT_TOKEN, "answerCallbackQuery", { callback_query_id: cb.id }));
        return new Response("OK");
      }
      const activeMode = await getActiveLockMode();
      if (activeMode) {
        const busyToast =
          activeMode === "feed"
            ? "busy eating. wait your turn."
            : "occupied. currently purring.";
        ctx.waitUntil(
          tgApi(env.BOT_TOKEN, "answerCallbackQuery", {
            callback_query_id: cb.id,
            text: busyToast,
            show_alert: false,
          })
        );
        return new Response("OK");
      }
      ctx.waitUntil(tgApi(env.BOT_TOKEN, "answerCallbackQuery", { callback_query_id: cb.id }));
      const safeName = formatSafeName(cb.from?.first_name);
      await acquireLock(action);
      ctx.waitUntil(runInteraction(env, action, safeName));
      return new Response("OK");
    }
    return new Response("tg-bodega-cat worker is running.", { status: 200 });
  },
};
