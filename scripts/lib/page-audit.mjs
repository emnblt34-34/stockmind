/**
 * Runs inside the browser (page.evaluate). Measures what can be measured
 * without a screen reader; an empty list means nothing was found.
 */
export function auditPage() {
  const visible = (item) => {
    const box = item.getBoundingClientRect();
    const style = getComputedStyle(item);
    return (
      box.width > 1 &&
      box.height > 1 &&
      box.right > 0 &&
      style.visibility !== "hidden" &&
      // The table head is hidden on purpose where rows are cards.
      !item.closest(".sr-only, .skip-link") &&
      !(innerWidth < 768 && item.closest(".data-table thead"))
    );
  };
  const name = (item) =>
    `${item.tagName.toLowerCase()}.${item.getAttribute("class") ?? ""} ${(
      item.getAttribute("aria-label") ||
      item.textContent ||
      item.id ||
      ""
    )
      .trim()
      .slice(0, 40)}`;

  // The canvas turns every CSS colour syntax into red, green, blue, alpha.
  const canvas = document.createElement("canvas").getContext("2d", {
    willReadFrequently: true,
  });
  const rgba = (colour) => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = colour;
    canvas.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const over = (top, below) => [
    ...[0, 1, 2].map((i) => top[i] * top[3] + below[i] * (1 - top[3])),
    1,
  ];
  const background = (item) => {
    const layers = [];
    for (let at = item; at; at = at.parentElement)
      layers.unshift(rgba(getComputedStyle(at).backgroundColor));
    return layers.reduce((below, top) => over(top, below), [255, 255, 255, 1]);
  };
  const luminance = (colour) => {
    const [r, g, b] = colour.slice(0, 3).map((value) => {
      const part = value / 255;
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
  };

  const problems = [];
  let lowestText = 21;
  let lowestBorder = 21;
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = texts.nextNode(); node; node = texts.nextNode()) {
    const item = node.parentElement;
    if (
      !node.data.trim() ||
      item.closest("script, style, option, [disabled], [aria-disabled=true]") ||
      !visible(item)
    )
      continue;
    const style = getComputedStyle(item);
    const below = background(item);
    const ratio = contrast(over(rgba(style.color), below), below);
    const size = Number.parseFloat(style.fontSize);
    const large =
      size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    lowestText = Math.min(lowestText, ratio);
    if (ratio < (large ? 3 : 4.5))
      problems.push(`contrast ${ratio.toFixed(2)}: ${name(item)}`);
  }
  for (const item of document.querySelectorAll(
    "input:not([type=hidden]), select",
  )) {
    if (!visible(item)) continue;
    const ratio = contrast(
      rgba(getComputedStyle(item).borderTopColor),
      background(item.parentElement),
    );
    lowestBorder = Math.min(lowestBorder, ratio);
    if (ratio < 3) problems.push(`border ${ratio.toFixed(2)}: ${item.id}`);
    if (!item.labels?.length) problems.push(`no label: ${item.id}`);
    for (const id of (item.getAttribute("aria-describedby") ?? "").split(" "))
      if (id && !document.getElementById(id))
        problems.push(`description missing: ${item.id}`);
  }
  for (const item of document.querySelectorAll(
    "a[href], button, input:not([type=hidden]), select, summary",
  )) {
    if (!visible(item)) continue;
    const { width, height } = item.getBoundingClientRect();
    // A link inside a sentence is as high as its line; that is the exception.
    const inSentence =
      getComputedStyle(item).display === "inline" && item.closest(".notice");
    if (!inSentence && Math.min(width, height) < 43.9)
      problems.push(`target ${width}x${height}: ${name(item)}`);
    if (item.tabIndex > 0) problems.push(`tabindex: ${name(item)}`);
  }
  for (const item of document.querySelectorAll(".data-table .button, .badge"))
    if (visible(item) && !item.closest(".active-filters")) {
      const range = document.createRange();
      range.selectNodeContents(item);
      const lines = new Set(
        [...range.getClientRects()].map(({ top }) => Math.round(top)),
      );
      if (lines.size > 1) problems.push(`broken over lines: ${name(item)}`);
    }

  if (document.documentElement.scrollWidth > innerWidth)
    problems.push("page is wider than the screen");
  for (const item of document.querySelectorAll("main *, header *"))
    if (visible(item) && item.getBoundingClientRect().right > innerWidth + 1)
      problems.push(`outside the screen: ${name(item)}`);

  // Something fixed over the page hides a heading without moving anything.
  const heading = document.querySelector("h1");
  if (heading && visible(heading) && !document.querySelector("dialog[open]")) {
    const box = heading.getBoundingClientRect();
    if (box.top >= 0 && box.top + 5 < innerHeight) {
      const top = document.elementFromPoint(box.left + 5, box.top + 5);
      if (top && !heading.contains(top) && !top.contains(heading))
        problems.push(`the title is covered by ${name(top)}`);
    }
  }

  let level = 0;
  for (const item of document.querySelectorAll("h1, h2, h3, h4")) {
    if (!visible(item)) continue;
    const next = Number(item.tagName[1]);
    if (next > level + 1) problems.push(`heading skips a level: ${name(item)}`);
    level = next;
  }
  for (const [selector, count] of [
    ["h1", 1],
    ["main", 1],
  ])
    if (document.querySelectorAll(selector).length !== count)
      problems.push(`not exactly one ${selector}`);
  const ids = [...document.querySelectorAll("[id]")].map(({ id }) => id);
  if (new Set(ids).size !== ids.length) problems.push("an id is used twice");
  return { problems, lowestText, lowestBorder, title: document.title };
}
