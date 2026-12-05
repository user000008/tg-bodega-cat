export const INNER_W = 28;
export const INNER_H = 10;

const STARS = [
  { x: 2, y: 0 },
  { x: 13, y: 0 },
  { x: 7, y: 1 },
  { x: 18, y: 1 },
  { x: 3, y: 2 },
];

export function escapeHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function createCanvas() {
  const grid = Array.from({ length: INNER_H }, () =>
    Array(INNER_W).fill(" ")
  );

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

export function drawBase(canvas, frame) {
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

export function formatCatHtml(boxText, captionHtml = "") {
  const codeBlock = `<code>${escapeHtml(boxText)}</code>`;
  return captionHtml ? `${codeBlock}\n\n${captionHtml}` : codeBlock;
}
