// The exploded notch in the hero. It borrows the real pieces from the demo
// further down, stacks them in 3D, and pulls them apart as the page scrolls.
// Scrolling back up puts them together again.
// The page itself scrolls normally; nothing is pinned. Phones and Reduce
// Motion get the pulled-apart view standing still.

// Back to front. x, y, w and h are in the app's own points, inside a
// 760 x 236 piece of screen. line is how far down its right edge a layer's
// label line starts, picked so the labels never run into each other.
const SCREEN_W = 760;
const SCREEN_H = 236;
const LAYERS = [
  { name: "screen", x: 0, y: 0, w: SCREEN_W, h: SCREEN_H, line: 0.75, title: "Your Mac", text: "The screen you already have" },
  { name: "shell", x: 60, y: 0, w: 640, h: 190, line: 0.9, title: "The notch", text: "Opens when you point at it" },
  { name: "player", x: 74, y: 40, w: 378, h: 140, line: 0.35, title: "Music", text: "Art, controls, live visualizer" },
  { name: "volume", x: 456, y: 40, w: 232, h: 140, line: 0.5, title: "Volume mixer", text: "A slider for every app" },
  { name: "tabs", x: 60, y: 0, w: 640, h: 38, line: 0.5, title: "Tabs", text: "Shelf, clipboard, timer, calendar" },
];

const TILT = 54;         // degrees, leaning back
const TURN = -20;        // degrees, turned to the left
const LAYER_GAP = 96;    // points between layers when fully apart
const WIDE_LABELS = 250; // px kept free on the right for the labels
const MAX_SCALE = 1.36;
const KEEP_DATA = ["i", "musicShuffle", "musicRepeat"];
const VIZ_STILL = [0.55, 0.95, 0.4, 0.75];
const toRad = (degrees) => (degrees * Math.PI) / 180;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const between = (from, to, t) => from + (to - from) * t;
const unit = (value) => Math.min(Math.max(value, 0), 1);

const figure = document.querySelector("[data-explode]");
if (figure) startExplode(figure);

/** A still copy of a piece of the demo: looks the same, does nothing. */
function copyOf(selector) {
  const copy = document.querySelector(`[data-story] ${selector}`).cloneNode(true);
  [copy, ...copy.querySelectorAll("*")].forEach((node) => {
    ["role", "tabindex", "aria-label"].forEach((name) => node.removeAttribute(name));
    // Kept: data-i (icon sizes hang off it) and the shuffle and repeat
    // markers (they dim those two buttons). The demo only looks these up
    // inside itself, so the copies can't be mistaken for it.
    Object.keys(node.dataset).filter((key) => !KEEP_DATA.includes(key)).forEach((key) => { delete node.dataset[key]; });
  });
  copy.classList.remove("slot-panel");
  return copy;
}

function buildLayer({ name, x, y, w, h }) {
  const layer = document.createElement("div");
  layer.className = `layer layer-${name}`;
  Object.assign(layer.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  if (name === "screen") layer.append(copyOf(".menubar"));
  if (name === "tabs") {
    layer.append(copyOf(".nh"));
    layer.querySelector(".nh-tabs button").classList.add("on");
  }
  if (name === "player") {
    layer.append(copyOf(".player"));
    // Caught mid-song, not at 0:00 with the visualizer flat.
    layer.querySelector(".seek-track b").style.transform = "scaleX(0.43)";
    layer.querySelector(".seek-times span").textContent = "1:22";
    layer.querySelectorAll(".viz i").forEach((bar, i) => { bar.style.transform = `scaleY(${VIZ_STILL[i]})`; });
  }
  if (name === "volume") layer.append(copyOf("[data-volume]"));
  return layer;
}

function buildLabel({ title, text }) {
  const label = document.createElement("li");
  const heading = document.createElement("b");
  const detail = document.createElement("span");
  heading.textContent = title;
  detail.textContent = text;
  label.append(heading, detail);
  return label;
}

function startExplode(figure) {
  const stage = document.createElement("div");
  stage.className = "explode-stage";
  stage.inert = true;
  stage.setAttribute("aria-hidden", "true");
  const layers = LAYERS.map(buildLayer);
  stage.append(...layers);

  // Listed top to bottom, the order the layers stack up in.
  const list = document.createElement("ul");
  list.className = "explode-labels";
  const labels = LAYERS.map(buildLabel);
  list.append(...[...labels].reverse());
  figure.replaceChildren(stage, list);
  figure.classList.add("ready");

  const wide = matchMedia("(min-width: 900px)");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let size = { width: 0, height: 0 };

  const isStill = () => !wide.matches || reduceMotion.matches;

  /** 0 when the notch is whole, 1 when it's fully apart. */
  function progress() {
    if (isStill()) return 1;
    const top = figure.getBoundingClientRect().top;
    const restTop = top + scrollY;
    // Fully apart once the figure is centered (or near the top, if it's tall).
    const apartTop = Math.max((innerHeight - size.height) / 2, 84);
    const opening = unit((restTop - top - 20) / Math.max(restTop - apartTop - 20, 1));
    return easeInOut(opening);
  }

  function draw() {
    const p = progress();
    stage.classList.toggle("apart", p > 0.02);
    const tilt = TILT * p;
    const turn = TURN * p;
    const cos = Math.cos(toRad(tilt));
    const sin = Math.sin(toRad(tilt));
    const cosTurn = Math.cos(toRad(turn));
    const sinTurn = Math.sin(toRad(turn));

    const room = wide.matches ? size.width - WIDE_LABELS * p : size.width;
    const footprint = between(SCREEN_W, SCREEN_W * cosTurn + SCREEN_H * Math.abs(sinTurn), p);
    const scale = Math.min(room / footprint, MAX_SCALE);
    const gap = LAYER_GAP * p;
    const spread = gap * (LAYERS.length - 1) * sin;
    const flatHeight = (SCREEN_H * cosTurn + SCREEN_W * Math.abs(sinTurn)) * cos;
    const centerX = room / 2;
    const centerY = (spread + flatHeight / 2) * scale;

    stage.style.transform =
      `translate(${centerX - SCREEN_W / 2}px, ${centerY - SCREEN_H / 2}px) scale(${scale}) rotateX(${tilt}deg) rotateZ(${turn}deg)`;

    layers.forEach((layer, index) => {
      const { x, y, w, h, line } = LAYERS[index];
      layer.style.transform = `translateZ(${gap * index + index * 0.1}px)`;
      if (!wide.matches) { labels[index].style.transform = ""; labels[index].style.opacity = ""; return; }
      // Where the layer's right edge lands on the page, so its line can reach it.
      const dx = x + w - SCREEN_W / 2;
      const dy = y + h * line - SCREEN_H / 2;
      const edgeX = centerX + (dx * cosTurn - dy * sinTurn) * scale;
      const edgeY = centerY + ((dx * sinTurn + dy * cosTurn) * cos - gap * index * sin) * scale;
      labels[index].style.transform = `translate(${edgeX}px, ${edgeY}px)`;
      labels[index].style.setProperty("--line", `${size.width - WIDE_LABELS + 40 - edgeX}px`);
      labels[index].style.opacity = unit((p - 0.8) / 0.2);
    });
    return (spread + flatHeight) * scale;
  }

  function layOut() {
    size = { width: figure.clientWidth, height: figure.clientHeight };
    const height = draw();
    // A still view is as tall as its own layers; the moving one has a fixed height.
    stage.parentElement.style.setProperty("--stage", isStill() ? `${Math.ceil(height)}px` : "");
    size = { ...size, height: figure.clientHeight };
    draw();
  }

  let queued = false;
  addEventListener("scroll", () => {
    if (queued || isStill()) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(); });
  }, { passive: true });
  new ResizeObserver(() => {
    if (figure.clientWidth !== size.width) layOut();
  }).observe(figure);
  addEventListener("resize", layOut);
  reduceMotion.addEventListener("change", layOut);
  layOut();
}
