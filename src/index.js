import { escapeHtml } from "./canvas.js";
import { pickStoryAndScript } from "./scripts.js";
import { renderSleepHtml, renderFeedHtml, renderPetHtml } from "./scenes.js";

const MIN_FRAME_MS = 2800;
const LOCK_TTL_SEC = 30;
const LOCK_CACHE_KEY = "https://cat-anim-lock.internal/state";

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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

async function getActiveLockMode() {
  if (Date.now() < memoryBusyUntil && memoryBusyMode) {
    return memoryBusyMode;
  }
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
        ctx.waitUntil(
          tgApi(env.BOT_TOKEN, "answerCallbackQuery", {
            callback_query_id: cb.id,
          })
        );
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

      ctx.waitUntil(
        tgApi(env.BOT_TOKEN, "answerCallbackQuery", {
          callback_query_id: cb.id,
        })
      );

      const safeName = formatSafeName(cb.from?.first_name);
      await acquireLock(action);
      ctx.waitUntil(runInteraction(env, action, safeName));
      return new Response("OK");
    }

    return new Response("tg-bodega-cat worker is running.", { status: 200 });
  },
};
