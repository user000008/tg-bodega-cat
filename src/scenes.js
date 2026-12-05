import { createCanvas, drawBase, escapeHtml, formatCatHtml } from "./canvas.js";

function buildCaption(step, script, safeName) {
  if (step === 0) {
    return `<i>${escapeHtml(script.setup)}</i>`;
  }
  if (step === 1) {
    return `<i>${escapeHtml(script.setup)}</i> <tg-spoiler>${escapeHtml(script.punch)}</tg-spoiler>`;
  }
  return `<i>— thanks, ${safeName}</i>`;
}

export function renderSleepHtml() {
  const canvas = createCanvas();
  drawBase(canvas, 0);
  canvas.putStr(4, 6, "( -.- )", false);
  canvas.putStr(12, 2, "zZz", true);
  return formatCatHtml(canvas.toString());
}

export function renderFeedHtml(story, step, script, safeName) {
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

export function renderPetHtml(story, step, script, safeName) {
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
