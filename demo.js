// The interactive notch on the landing page (desktop only), copied from the
// app's own views. Everything here is pretend: nothing is sent anywhere and
// nothing is saved.

const SCENE_COUNT = 7;
const NAV_HEIGHT = 72;
/// 1–5 pick the app's five tabs: Home, Shelf, Clipboard, Timer, Calendar.
const TAB_SCENES = [0, 3, 4, 5, 6];

// Calendar: the app's timeline is 96pt per hour with 24pt rows.
const CAL_START = 12 * 60;   // the track begins at noon
const CAL_SPAN = 10 * 60;    // and runs ten hours
const CAL_NOW = 16 * 60 + 12 - CAL_START; // the menu bar says 4:12 PM
const HOUR_PT = 96;
const HOUR_ROW = 14;
const LANE_H = 24;
const LANE_GAP = 3;
const LANES = 3;
const SNAP = 15;
const MIN_LEN = 15;
const EDGE_GRAB = 12;
const DRAG_THRESHOLD = 4;

const TIMER_UNDO_MS = 8000;
const DELETE_CONFIRM_MS = 3000;
const SONG_SECONDS = 192;
const LYRIC_SECONDS = 5;
const LYRICS = [
  "The harbor lights are folding down",
  "Every window learns your name",
  "I kept the quiet, you kept the time",
  "Neither one of us to blame",
  "Carry me back to the low tide hours",
  "Where the evening hums in blue",
  "Say it slow and say it twice",
  "I'll be the light that finds you",
];

const clamp = (value, low, high) => Math.min(Math.max(value, low), high);
const snap = (minutes) => Math.round(minutes / SNAP) * SNAP;

/// Minutes after noon as a clock time: 255 → "4:15 PM".
function formatTime(minutes) {
  const total = CAL_START + minutes;
  const hour = Math.floor(total / 60) % 24;
  return `${hour % 12 || 12}:${String(total % 60).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

/// The timer's readout: "5:00", "1:00:00".
function formatClock(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = String(whole % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

/// Each event takes the first row that's free, so overlapping events stack.
function assignLanes(events) {
  const laneEnds = [];
  const lanes = new Map();
  [...events].sort((a, b) => a.start - b.start || b.len - a.len).forEach((event) => {
    let lane = laneEnds.findIndex((end) => end <= event.start);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = event.start + event.len;
    lanes.set(event.id, lane);
  });
  return lanes;
}

/// What a drag does, as in the app: "move" shifts the event, "end" moves its
/// end edge. Edges land on 15 minutes; nothing gets shorter than 15 minutes
/// or leaves the timeline.
function dragged(event, mode, deltaMinutes) {
  const end = event.start + event.len;
  if (mode === "end") {
    const newEnd = clamp(snap(end + deltaMinutes), event.start + MIN_LEN, CAL_SPAN);
    return { ...event, len: newEnd - event.start };
  }
  return { ...event, start: clamp(snap(event.start + deltaMinutes), 0, CAL_SPAN - event.len) };
}

/// Quick add, as in the app: "Lunch with Sam 1pm" or "Gym 6-7pm" becomes a
/// title and a time on the demo's day. Times without am or pm read as the
/// afternoon, since the demo's day runs noon to 10 PM. Null without a time
/// or outside the day.
function parseQuickAdd(text) {
  const match = text.match(/(?:\bat\s+)?\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?(?:\s*[-–]\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?)?\b/i);
  if (!match) return null;
  const [, h1, m1, mer1, h2, m2, mer2] = match;
  const toMinutes = (h, m, mer) => {
    let hour = Number(h) % 12;
    if ((mer || "pm").toLowerCase() === "pm") hour += 12;
    return hour * 60 + Number(m || 0) - CAL_START;
  };
  const start = toMinutes(h1, m1, mer1 || mer2);
  const end = h2 ? toMinutes(h2, m2, mer2 || mer1) : start + 60;
  if (start < 0 || end > CAL_SPAN || end <= start) return null;
  const title = (text.slice(0, match.index) + " " + text.slice(match.index + match[0].length)).replace(/\s+/g, " ").trim();
  return { title: title || "New event", start, len: end - start };
}

if (typeof module !== "undefined") module.exports = { snap, formatTime, formatClock, assignLanes, dragged, parseQuickAdd };

// SF Symbols-style icons, drawn on a 24-point grid.
const S = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';
const ICONS = {
  house: `<path fill="currentColor" d="M12 2.8 1.9 11.4a1 1 0 0 0 1.3 1.5l.8-.7V20a1.5 1.5 0 0 0 1.5 1.5h4.1v-6h4.8v6h4.1A1.5 1.5 0 0 0 20 20v-7.8l.8.7a1 1 0 0 0 1.3-1.5Z"/>`,
  tray: `<path fill="currentColor" fill-rule="evenodd" d="M6.4 4.5h11.2c.8 0 1.5.5 1.8 1.2l2.6 5.8V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6.5l2.6-5.8c.3-.7 1-1.2 1.8-1.2Zm-1.8 7H9a3 3 0 0 0 6 0h4.4l-2.1-5H6.7Z"/>`,
  clipboard: `<path fill="currentColor" d="M7 4h1.3a1 1 0 0 0 1 .9h5.4a1 1 0 0 0 1-.9H17a2.5 2.5 0 0 1 2.5 2.5v13A2.5 2.5 0 0 1 17 22H7a2.5 2.5 0 0 1-2.5-2.5v-13A2.5 2.5 0 0 1 7 4Zm2.5-2h5a1 1 0 0 1 1 1v.9a.5.5 0 0 1-.5.5H9a.5.5 0 0 1-.5-.5V3a1 1 0 0 1 1-1Z"/>`,
  timer: `<g ${S} stroke-width="2"><path d="M12 4.5A8.5 8.5 0 1 1 6 7"/><path d="M12 13 8.2 9.2"/><path d="M12 4.5v2.5"/></g>`,
  calendar: `<g ${S} stroke-width="1.8"><rect x="3.5" y="4.5" width="17" height="16" rx="3.5"/><path d="M3.5 9.5h17"/></g><g fill="currentColor"><circle cx="8" cy="13" r="1.1"/><circle cx="12" cy="13" r="1.1"/><circle cx="16" cy="13" r="1.1"/><circle cx="8" cy="16.8" r="1.1"/><circle cx="12" cy="16.8" r="1.1"/></g>`,
  speaker: `<g ${S} stroke-width="1.8"><path d="M3.5 9.2h3L11 5.3v13.4l-4.5-3.9h-3a1 1 0 0 1-1-1V10.2a1 1 0 0 1 1-1Z"/><path d="M15 9a4.2 4.2 0 0 1 0 6"/><path d="M17.8 6.5a7.8 7.8 0 0 1 0 11"/></g>`,
  speakerFill: `<path fill="currentColor" d="M3.5 9.2h3L11 5.3v13.4l-4.5-3.9h-3a1 1 0 0 1-1-1V10.2a1 1 0 0 1 1-1Z"/><g ${S} stroke-width="1.8"><path d="M15 9a4.2 4.2 0 0 1 0 6"/><path d="M17.8 6.5a7.8 7.8 0 0 1 0 11"/></g>`,
  quote: `<path ${S} stroke-width="1.8" d="M5.5 3.5h13A2.5 2.5 0 0 1 21 6v8.5a2.5 2.5 0 0 1-2.5 2.5H11l-5 4v-4h-.5A2.5 2.5 0 0 1 3 14.5V6a2.5 2.5 0 0 1 2.5-2.5Z"/><g fill="currentColor"><circle cx="9.3" cy="9.6" r="1.5"/><circle cx="14.7" cy="9.6" r="1.5"/><path d="M8.6 10.3c.9.4 1.6 1.4.9 2.9h-1c.5-.9.3-1.6-.2-2Zm5.4 0c.9.4 1.6 1.4.9 2.9h-1c.5-.9.3-1.6-.2-2Z"/></g>`,
  quoteFill: `<path fill="currentColor" d="M5.5 3.5h13A2.5 2.5 0 0 1 21 6v8.5a2.5 2.5 0 0 1-2.5 2.5H11l-5 4v-4h-.5A2.5 2.5 0 0 1 3 14.5V6a2.5 2.5 0 0 1 2.5-2.5Z"/><g fill="#000"><circle cx="9.3" cy="9.6" r="1.5"/><circle cx="14.7" cy="9.6" r="1.5"/></g>`,
  gear: `<g ${S} stroke-width="1.7"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></g>`,
  play: `<path fill="currentColor" d="M7 4.6v14.8a1 1 0 0 0 1.5.9l12-7.4a1 1 0 0 0 0-1.8l-12-7.4A1 1 0 0 0 7 4.6Z"/>`,
  pause: `<g fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1.2"/><rect x="14" y="4.5" width="4" height="15" rx="1.2"/></g>`,
  flag: `<g fill="currentColor"><rect x="5" y="3.5" width="2" height="17" rx="1"/><path d="M7 4.5h11l-2.6 4 2.6 4H7z"/></g>`,
  stop: `<rect fill="currentColor" x="5.5" y="5.5" width="13" height="13" rx="2.5"/>`,
  back: `<path fill="currentColor" d="M11 6.3v11.4a.8.8 0 0 1-1.3.6L2.6 12.6a.8.8 0 0 1 0-1.2l7.1-5.7a.8.8 0 0 1 1.3.6Zm10 0v11.4a.8.8 0 0 1-1.3.6l-7.1-5.7a.8.8 0 0 1 0-1.2l7.1-5.7a.8.8 0 0 1 1.3.6Z"/>`,
  forward: `<path fill="currentColor" transform="matrix(-1 0 0 1 24 0)" d="M11 6.3v11.4a.8.8 0 0 1-1.3.6L2.6 12.6a.8.8 0 0 1 0-1.2l7.1-5.7a.8.8 0 0 1 1.3.6Zm10 0v11.4a.8.8 0 0 1-1.3.6l-7.1-5.7a.8.8 0 0 1 0-1.2l7.1-5.7a.8.8 0 0 1 1.3.6Z"/>`,
  shuffle: `<g ${S} stroke-width="2"><path d="M3 7h3.5c4.5 0 6.5 10 11 10H21"/><path d="M3 17h3.5c1.8 0 3-1.5 4.2-3.5"/><path d="M13.3 10.5C14.5 8.5 15.7 7 17.5 7H21"/><path d="M18.5 4.5 21 7l-2.5 2.5"/><path d="M18.5 14.5 21 17l-2.5 2.5"/></g>`,
  repeat: `<g ${S} stroke-width="2"><path d="M4 11V9.5A2.5 2.5 0 0 1 6.5 7H20"/><path d="M17 4l3 3-3 3"/><path d="M20 13v1.5a2.5 2.5 0 0 1-2.5 2.5H4"/><path d="M7 20l-3-3 3-3"/></g>`,
  reset: `<g ${S} stroke-width="2.6"><path d="M5 12.5A7 7 0 1 0 7.2 7.3"/><path d="M4.6 4.2v3.9h3.9"/></g>`,
  undo: `<g ${S} stroke-width="2.6"><path d="M9 5 4.5 9.5 9 14"/><path d="M4.5 9.5H15a4.5 4.5 0 0 1 0 9h-3"/></g>`,
  history: `<g ${S} stroke-width="2.2"><path d="M4 12a8 8 0 1 0 2.3-5.6"/><path d="M4 4v3.8h3.8"/><path d="M12 8v4.3l2.8 1.7"/></g>`,
  chevL: `<path ${S} stroke-width="3" d="M15 5l-7 7 7 7"/>`,
  chevR: `<path ${S} stroke-width="3" d="M9 5l7 7-7 7"/>`,
  expand: `<g ${S} stroke-width="2.8"><path d="M14 4h6v6"/><path d="M20 4l-6 6"/><path d="M10 20H4v-6"/><path d="M4 20l6-6"/></g>`,
  x: `<path ${S} stroke-width="3.2" d="M6 6l12 12M18 6 6 18"/>`,
  plus: `<path ${S} stroke-width="2.8" d="M12 5v14M5 12h14"/>`,
  trash: `<path fill="currentColor" d="M9 3h6l.8 1.5H20v2H4v-2h4.2Zm-3.5 5h13l-1 12a2 2 0 0 1-2 1.8H8.5a2 2 0 0 1-2-1.8Z"/>`,
  check: `<path ${S} stroke-width="3.4" d="M5 12.5l4.5 4.5L19 7.5"/>`,
  splitRows: `<g ${S} stroke-width="2"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M3.5 12h17"/></g>`,
  splitCols: `<g ${S} stroke-width="2"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9.2 4.5v15M14.8 4.5v15"/></g>`,
  calSmall: `<g ${S} stroke-width="2.2"><rect x="3.5" y="4.5" width="17" height="16" rx="3"/><path d="M3.5 9.5h17"/></g>`,
  openApp: `<g ${S} stroke-width="2.4"><path d="M10 5H6.5A2.5 2.5 0 0 0 4 7.5v10A2.5 2.5 0 0 0 6.5 20h10a2.5 2.5 0 0 0 2.5-2.5V14"/><path d="M13 4h7v7"/><path d="M20 4l-9 9"/></g>`,
  docText: `<g ${S} stroke-width="2"><path d="M14 2.8H6.8A1.8 1.8 0 0 0 5 4.6v14.8a1.8 1.8 0 0 0 1.8 1.8h10.4a1.8 1.8 0 0 0 1.8-1.8V7.8Z"/><path d="M14 2.8v5h5"/><path d="M8.5 13h7M8.5 16.5h5"/></g>`,
  link: `<g ${S} stroke-width="2.2"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></g>`,
  photoLine: `<g ${S} stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="8.5" cy="10" r="1.6"/><path d="M4 17.5l5-5 3.5 3.5 2.5-2.5 5 5"/></g>`,
  note: `<g fill="currentColor"><path d="M9 6.2 19.5 3.8v11.4h-2.2V7.1L11.2 8.5v9.2H9Z"/><ellipse cx="6.8" cy="17.8" rx="3" ry="2.4"/><ellipse cx="17.1" cy="15.4" rx="3" ry="2.4"/></g>`,
  bubble: `<path fill="currentColor" d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/>`,
  video: `<g fill="currentColor"><rect x="2" y="6.5" width="13.5" height="11" rx="2.5"/><path d="M16.5 10.5 22 7.2v9.6l-5.5-3.3Z"/></g>`,
  globe: `<g ${S} stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.5 3.6 5.6 3.6 9s-1.1 6.5-3.6 9c-2.5-2.5-3.6-5.6-3.6-9S9.5 5.5 12 3Z"/></g>`,
  richtext: `<rect fill="currentColor" x="3.5" y="1.5" width="17" height="21" rx="3"/><g fill="#000" opacity="0.55"><path d="M7 5.5h3.4l1.7 5.5h-1.6l-.4-1.3H8.3l-.4 1.3H6.3Zm1.7 3h1.5L9.5 6.3Z"/><rect x="13.2" y="5.8" width="4" height="1.5" rx=".75"/><rect x="13.2" y="8.8" width="4" height="1.5" rx=".75"/><path d="M6.5 13.5h11v6h-11Zm1.5 4.5 2.8-2.8 2 2 1.5-1.5 2.2 2.3Z"/></g>`,
  photo: `<rect fill="currentColor" x="1.5" y="4" width="21" height="16" rx="3.5"/><g fill="#000" opacity="0.5"><circle cx="7.8" cy="9.3" r="2.1"/><path d="M3.5 18l5.5-5.5 3.5 3.5 3-3 5 5Z"/></g>`,
  film: `<rect fill="currentColor" x="1.5" y="4" width="21" height="16" rx="2.5"/><g fill="#000" opacity="0.55"><rect x="6.5" y="11" width="11" height="2" rx="1"/><rect x="3" y="6" width="2" height="2" rx=".5"/><rect x="3" y="11" width="2" height="2" rx=".5"/><rect x="3" y="16" width="2" height="2" rx=".5"/><rect x="19" y="6" width="2" height="2" rx=".5"/><rect x="19" y="11" width="2" height="2" rx=".5"/><rect x="19" y="16" width="2" height="2" rx=".5"/></g>`,
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}

function paintIcons(root) {
  root.querySelectorAll("[data-i]").forEach((node) => { node.innerHTML = icon(node.dataset.i); });
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function iconEl(name, className = "") {
  const node = el("i", className);
  node.dataset.i = name;
  node.innerHTML = icon(name);
  return node;
}

if (typeof document !== "undefined") {
  const story = document.querySelector("[data-story]");
  if (story) startDemo(story);
}

function startDemo(story) {
  paintIcons(story);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const desktop = matchMedia("(min-width: 900px)");
  const pin = story.querySelector(".story-pin");
  const notch = story.querySelector("[data-notch]");
  const views = [...story.querySelectorAll("[data-view]")];
  const captions = [...story.querySelectorAll(".caption")];
  const dots = [...story.querySelectorAll(".dots [data-go]")];
  const tabs = [...story.querySelectorAll("[data-tab]")];
  const toggles = [...story.querySelectorAll("[data-toggle]")];
  const pill = el("span", "tab-pill");
  tabs[0].parentElement.prepend(pill);

  const volume = setUpVolume(story.querySelector("[data-volume]"));
  const frameHooks = [
    setUpMusic(story, volume, reducedMotion),
    setUpTimer(story.querySelector("[data-timer]")),
  ];
  setUpCalendar(story);
  setUpShelf(story, notch);
  setUpClipboard(story.querySelector("[data-clipboard]"));

  let current = -1;
  function showScene(index) {
    if (index === current) return;
    current = index;
    story.dataset.scene = index;
    const view = index <= 2 ? 0 : index;
    views.forEach((v) => v.classList.toggle("on", Number(v.dataset.view) === view));
    tabs.forEach((t) => t.classList.toggle("on", Number(t.dataset.tab) === view));
    const activeTab = tabs.find((t) => Number(t.dataset.tab) === view);
    pill.style.width = `${activeTab.offsetWidth}px`;
    pill.style.left = `${activeTab.offsetLeft}px`;
    toggles.forEach((t) => {
      const on = Number(t.dataset.toggle) === index;
      const name = t.dataset.toggle === "1" ? "speaker" : "quote";
      t.querySelector("[data-i]").innerHTML = icon(on ? `${name}Fill` : name);
    });
    captions.forEach((caption, i) => {
      caption.classList.toggle("on", i === index);
      caption.classList.toggle("past", i < index);
      caption.classList.toggle("future", i > index);
    });
    dots.forEach((dot) => dot.classList.toggle("on", Number(dot.dataset.go) === index));
  }

  const scrollRange = () => story.getBoundingClientRect().height - pin.offsetHeight;

  function update() {
    if (!desktop.matches) return;
    const rect = story.getBoundingClientRect();
    notch.classList.toggle("open", rect.top < innerHeight * 0.75 && rect.bottom > innerHeight * 0.25);
    const progress = clamp((NAV_HEIGHT - rect.top) / scrollRange(), 0, 0.9999);
    showScene(Math.floor(progress * SCENE_COUNT));
  }

  /// The page always jumps straight to the scene. The screen is pinned, so
  /// the jump can't be seen; the scene change animates on its own. A smooth
  /// scroll here dragged the pinned screen through ~60vh of page per click,
  /// faster than Chrome could repaint it, which flashed black.
  function goTo(index, fromKeyboard) {
    if (fromKeyboard) {
      // Keyboard shortcuts switch at once, never animated.
      story.classList.add("instant");
      requestAnimationFrame(() => requestAnimationFrame(() => story.classList.remove("instant")));
    }
    showScene(index);
    const top = scrollY + story.getBoundingClientRect().top - NAV_HEIGHT + (scrollRange() * (index + 0.5)) / SCENE_COUNT;
    scrollTo({ top, behavior: "instant" });
  }

  let scheduled = false;
  addEventListener("scroll", () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; update(); });
  }, { passive: true });
  addEventListener("resize", update);
  story.querySelectorAll("[data-go]").forEach((button) =>
    button.addEventListener("click", () => goTo(Number(button.dataset.go))));
  // The speaker and lyrics buttons open their panel beside the player, or close it.
  toggles.forEach((button) => button.addEventListener("click", () => {
    const target = Number(button.dataset.toggle);
    goTo(current === target ? 0 : target);
  }));

  // 1–5, the same shortcuts as the app. Instant, never animated. Not while
  // typing an event's name, and not with a modifier held.
  addEventListener("keydown", (event) => {
    const typing = event.target.closest?.("input, textarea, [contenteditable]");
    const held = event.altKey || event.metaKey || event.ctrlKey || event.shiftKey;
    const match = !typing && !held && /^Digit([1-5])$/.exec(event.code);
    const rect = story.getBoundingClientRect();
    if (!match || !desktop.matches || rect.bottom < 0 || rect.top > innerHeight) return;
    event.preventDefault();
    goTo(TAB_SCENES[Number(match[1]) - 1], true);
  });

  let visible = false;
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(story);
  let last = performance.now();
  (function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (visible) frameHooks.forEach((hook) => hook(now, dt, current));
    requestAnimationFrame(frame);
  })(last);

  update();
  const deepLink = /^#scene-([1-7])$/.exec(location.hash);
  if (deepLink) addEventListener("load", () => goTo(Number(deepLink[1]) - 1, true));
}

// ---------- Volume ----------

function setUpVolume(root) {
  const levels = { master: 0.62, spotify: 0.8, discord: 0.35, zoom: 1, safari: 0.6 };
  const masterIcon = root.querySelector("[data-master-icon]");
  const ARCS = ["M14.8 9.6a3.4 3.4 0 0 1 0 4.8", "M17.3 7.4a6.6 6.6 0 0 1 0 9.2", "M19.8 5.2a9.8 9.8 0 0 1 0 13.6"];

  function paint(key) {
    const slider = root.querySelector(`.vs[data-key="${key}"]`);
    const value = Math.round(levels[key] * 100);
    slider.style.setProperty("--v", levels[key]);
    slider.setAttribute("aria-valuenow", value);
    root.querySelector(`[data-value-for="${key}"]`).textContent = value;
    if (key !== "master") return;
    // The speaker shows one, two or three waves, or a slash when muted.
    const waves = levels.master <= 0 ? 0 : levels.master < 0.34 ? 1 : levels.master < 0.67 ? 2 : 3;
    const extra = waves
      ? `<g ${S} stroke-width="2">${ARCS.slice(0, waves).map((d) => `<path d="${d}"/>`).join("")}</g>`
      : `<path ${S} stroke-width="2" d="M14 9.5l5 5M19 9.5l-5 5"/>`;
    masterIcon.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2.5 9.2h3L10 5.3v13.4l-4.5-3.9h-3a1 1 0 0 1-1-1V10.2a1 1 0 0 1 1-1Z"/>${extra}</svg>`;
  }

  root.querySelectorAll(".vs").forEach((slider) => {
    const key = slider.dataset.key;
    const set = (clientX) => {
      const rect = slider.getBoundingClientRect();
      const knob = slider.querySelector(".vs-knob").getBoundingClientRect().width;
      levels[key] = clamp((clientX - rect.left - knob / 2) / Math.max(1, rect.width - knob), 0, 1);
      paint(key);
    };
    slider.addEventListener("pointerdown", (down) => {
      slider.setPointerCapture(down.pointerId);
      slider.classList.add("held");
      set(down.clientX);
      const move = (e) => set(e.clientX);
      const end = () => {
        slider.classList.remove("held");
        slider.removeEventListener("pointermove", move);
        slider.removeEventListener("pointerup", end);
        slider.removeEventListener("pointercancel", end);
      };
      slider.addEventListener("pointermove", move);
      slider.addEventListener("pointerup", end);
      slider.addEventListener("pointercancel", end);
    });
    slider.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[event.key];
      if (step === undefined) return;
      event.preventDefault();
      levels[key] = clamp(levels[key] + step, 0, 1);
      paint(key);
    });
    paint(key);
  });

  return { levels };
}

// ---------- Music and lyrics ----------

function setUpMusic(story, volume, reducedMotion) {
  const playButton = story.querySelector("[data-music-play]");
  const progress = story.querySelector("[data-progress]");
  const clock = story.querySelector("[data-music-time]");
  const bars = [...story.querySelectorAll(".viz i")];
  const lyricsBox = story.querySelector("[data-lyrics]");
  const list = el("div", "lyrics-list");
  const rows = LYRICS.map((line, index) => {
    const row = el("div", "lyric", line);
    row.addEventListener("click", () => { time = index * LYRIC_SECONDS; paint(); });
    list.appendChild(row);
    return row;
  });
  lyricsBox.appendChild(list);

  story.querySelectorAll("[data-music-restart]").forEach((b) => b.addEventListener("click", () => { time = 0; paint(); }));
  story.querySelectorAll("[data-music-shuffle], [data-music-repeat]").forEach((b) =>
    b.addEventListener("click", () => b.classList.toggle("lit")));

  let playing = true;
  let time = 0;

  function paint() {
    const active = Math.floor(time / LYRIC_SECONDS) % LYRICS.length;
    rows.forEach((row, i) => {
      row.classList.toggle("on", i === active);
      row.style.opacity = [1, 0.45, 0.25][Math.abs(i - active)] ?? 0.12;
    });
    // Center the current line in the 130pt panel.
    const rowStep = rows[0].offsetHeight || 42;
    list.style.transform = `translateY(${65 - rowStep / 2 - active * rowStep}px)`;
    progress.style.transform = `scaleX(${time / SONG_SECONDS})`;
    clock.textContent = formatClock(time);
    playButton.querySelector("[data-i]").innerHTML = icon(playing ? "pause" : "play");
  }

  playButton.addEventListener("click", () => { playing = !playing; paint(); });
  paint();

  return function frame(now, dt) {
    if (playing) {
      const before = Math.floor(time / LYRIC_SECONDS);
      time = time + dt >= SONG_SECONDS ? 0 : time + dt;
      progress.style.transform = `scaleX(${time / SONG_SECONDS})`;
      clock.textContent = formatClock(time);
      if (Math.floor(time / LYRIC_SECONDS) !== before) paint();
    }
    // Louder when Spotify and the master are up, flat when muted.
    const loudness = volume.levels.master * volume.levels.spotify;
    bars.forEach((bar, i) => {
      const wave = 0.35 + 0.65 * Math.abs(Math.sin((now / 1000) * (2.4 + i * 0.8) + i));
      const height = playing && !reducedMotion ? 0.15 + 0.85 * wave * loudness : 0.25;
      bar.style.transform = `scaleY(${height})`;
    });
  };
}

// ---------- Timer and stopwatch ----------

function setUpTimer(root) {
  const readout = root.querySelector("[data-readout]");
  const centis = root.querySelector("[data-cs]");
  const ring = root.querySelector(".ring-fill");
  const chips = [...root.querySelectorAll("[data-secs]")];
  const modeButtons = [...root.querySelectorAll("[data-mode]")];
  const play = root.querySelector("[data-timer-play]");
  const cancel = root.querySelector("[data-timer-cancel]");
  const undoButton = root.querySelector("[data-timer-undo]");
  const lapNow = root.querySelector("[data-lap-now]");
  const lapList = root.querySelector("[data-laps]");
  const CIRCUMFERENCE = 257.6;

  let mode = "timer";
  let target = 300;
  let remaining = target;
  let elapsed = 0;
  let running = false;
  let laps = []; // stopwatch time at each lap, oldest first
  let undo = null; // { remaining, elapsed, running, laps, until }
  let shownIcons = "";

  // As in the app: the left button cancels, or laps a running stopwatch.
  const isLapping = () => mode === "stopwatch" && running;
  const canCancel = () => isLapping() || (mode === "timer" ? running || remaining !== target : elapsed > 0);
  const stamp = (seconds) => `${formatClock(seconds)}.${String(Math.floor((seconds % 1) * 100)).padStart(2, "0")}`;

  function renderLaps() {
    const lengths = laps.map((at, i) => at - (i ? laps[i - 1] : 0)).reverse();
    lapList.innerHTML = lengths
      .map((length, i) => `<span class="lap-chip${i ? "" : " newest"}">Lap ${lengths.length - i} <b>${stamp(length)}</b></span>`)
      .join("");
  }

  function paint() {
    root.classList.toggle("stopwatch", mode === "stopwatch");
    root.classList.toggle("done", mode === "timer" && remaining <= 0);
    if (mode === "timer") {
      readout.textContent = formatClock(Math.ceil(remaining));
      centis.textContent = "";
      ring.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - remaining / target));
    } else {
      readout.textContent = formatClock(elapsed);
      centis.textContent = `.${String(Math.floor((elapsed % 1) * 100)).padStart(2, "0")}`;
    }
    lapNow.textContent = mode === "stopwatch" && laps.length
      ? `Lap ${laps.length + 1}  ${stamp(elapsed - laps[laps.length - 1])}` : "";
    const icons = `${running}${isLapping()}`;
    if (icons !== shownIcons) {
      shownIcons = icons;
      play.querySelector("[data-i]").innerHTML = icon(running ? "pause" : "play");
      play.setAttribute("aria-label", running ? "Pause" : "Play");
      cancel.querySelector("[data-i]").innerHTML = icon(isLapping() ? "flag" : "x");
      cancel.setAttribute("aria-label", isLapping() ? "Lap" : "Cancel");
    }
    cancel.classList.toggle("dim", !canCancel());
  }

  function pick(seconds) {
    target = remaining = seconds;
    running = false;
    undo = null;
    chips.forEach((chip) => chip.classList.toggle("on", Number(chip.dataset.secs) === seconds));
    paint();
  }

  chips.forEach((chip) => chip.addEventListener("click", () => {
    const seconds = Number(chip.dataset.secs);
    // Picking the selected length again starts it over.
    if (seconds === target) { remaining = target; running = true; paint(); return; }
    pick(seconds);
  }));
  modeButtons.forEach((button) => button.addEventListener("click", () => {
    mode = button.dataset.mode;
    running = false;
    undo = null;
    modeButtons.forEach((b) => b.classList.toggle("on", b === button));
    paint();
  }));
  // One button: pauses what's running, otherwise plays.
  play.addEventListener("click", () => {
    if (!running && mode === "timer" && remaining <= 0) remaining = target;
    running = !running;
    paint();
  });
  cancel.addEventListener("click", () => {
    if (!canCancel()) return;
    if (isLapping()) {
      laps = [...laps, elapsed];
    } else {
      undo = { remaining, elapsed, running, laps, until: performance.now() + TIMER_UNDO_MS };
      remaining = target;
      elapsed = 0;
      running = false;
      laps = [];
    }
    renderLaps();
    paint();
  });
  undoButton.addEventListener("click", () => {
    if (!undo) return;
    ({ remaining, elapsed, running, laps } = undo);
    undo = null;
    renderLaps();
    paint();
  });

  paint();
  return function frame(now, dt) {
    if (running) {
      if (mode === "timer") {
        remaining = Math.max(0, remaining - dt);
        if (remaining === 0) running = false;
      } else {
        elapsed += dt;
      }
      paint();
    }
    if (undo && now > undo.until) undo = null;
    undoButton.classList.toggle("gone", !undo);
  };
}

// ---------- Calendar ----------

function setUpCalendar(story) {
  const root = story.querySelector("[data-calendar]");
  const viewport = root.querySelector("[data-cal-viewport]");
  const track = root.querySelector("[data-cal-track]");
  const overlay = root.querySelector("[data-cal-overlay]");
  const resetLink = story.querySelector("[data-cal-reset]");
  const TRACK_WIDTH = (CAL_SPAN / 60) * HOUR_PT;
  // Top to bottom, as in the app: 40pt an hour, times down the left.
  const V_HOUR = 40;
  const GUTTER = 34;
  const orientButton = root.querySelector("[data-cal-orient]");
  let vertical = false;
  const CALENDARS = { Work: "#0a84ff", School: "#bf5af2", Study: "#40c8e0", Personal: "#30d158", Friends: "#ff9f0a" };
  const starting = () => [
    { id: "standup", title: "Standup", calendar: "Work", start: 30, len: 15 },
    { id: "review", title: "Design review", calendar: "Work", start: 90, len: 60 },
    { id: "office", title: "Office hours", calendar: "School", start: 120, len: 60 },
    { id: "study", title: "DSA study", calendar: "Study", start: 210, len: 90 },
    { id: "gym", title: "Gym", calendar: "Personal", start: 375, len: 60 },
    { id: "dinner", title: "Dinner with Sam", calendar: "Friends", start: 450, len: 60 },
  ];
  let events = starting();
  let offset = 0;
  // Undo, as in the app: a message says what the last change saved, with
  // Undo beside it. Changes come back one at a time, newest first, with no
  // time limit; the x keeps everything as it is.
  const toast = root.querySelector("[data-cal-toast]");
  const toastText = root.querySelector("[data-cal-toast-text]");
  let history = []; // { before, message }
  function showToast() {
    const latest = history[history.length - 1];
    if (latest) toastText.textContent = latest.message;
    toast.classList.toggle("on", Boolean(latest));
  }
  function remember(before, message) {
    history.push({ before, message });
    showToast();
  }
  root.querySelector("[data-cal-undo]").addEventListener("click", () => {
    if (!history.length) return;
    events = history.pop().before;
    closeDetails();
    render();
    showToast();
  });
  root.querySelector("[data-cal-dismiss]").addEventListener("click", () => {
    history = [];
    showToast();
  });
  const nodes = new Map();
  const minutesToPt = (minutes) => (minutes / 60) * (vertical ? V_HOUR : HOUR_PT);
  const trackLength = () => (vertical ? (CAL_SPAN / 60) * V_HOUR : TRACK_WIDTH);
  const viewLength = () => (vertical ? viewport.clientHeight : viewport.clientWidth);

  // Hour labels and lines, and the red now line, laid out
  // across or down depending on the view.
  function drawGrid() {
    track.querySelectorAll(".grid").forEach((node) => node.remove());
    track.classList.toggle("vertical", vertical);
    viewport.classList.toggle("vertical", vertical);
    track.style.width = vertical ? "100%" : `${TRACK_WIDTH}px`;
    track.style.height = vertical ? `${trackLength()}px` : "";
    const grid = [];
    for (let h = 0; h < CAL_SPAN / 60; h++) {
      const hour = (12 + h) % 24;
      const label = el("span", "grid hour-label", `${hour % 12 || 12}${hour >= 12 ? "pm" : "am"}`);
      const line = el("span", "grid hour-line");
      if (vertical) {
        label.style.cssText = `top:${h * V_HOUR - 5}px;left:0;width:${GUTTER - 6}px;text-align:right`;
        line.style.cssText = `top:${h * V_HOUR}px;left:${GUTTER}px;right:0;width:auto;height:1px`;
      } else {
        label.style.left = `${h * HOUR_PT + 4}px`;
        line.style.left = `${h * HOUR_PT}px`;
      }
      grid.push(label, line);
    }
    const nowLine = el("span", "grid now-line");
    const now = minutesToPt(CAL_NOW);
    if (vertical) {
      nowLine.style.cssText = `top:${now - 0.75}px;left:${GUTTER}px;right:0;width:auto;height:1.5px`;
    } else {
      nowLine.style.left = `${now - 0.75}px`;
    }
    grid.push(nowLine);
    track.prepend(...grid);
  }

  function setOffset(value) {
    offset = clamp(value, 0, Math.max(0, trackLength() - viewLength()));
    track.style.transform = vertical ? `translateY(${-offset}px)` : `translateX(${-offset}px)`;
  }
  // Like the app: "now" sits a third of the way in.
  const showNow = () => setOffset(minutesToPt(CAL_NOW) - viewLength() / 3);
  drawGrid();
  requestAnimationFrame(showNow);
  // Across, a sideways swipe scrolls the day and an up-and-down one still
  // scrolls the page. Down, an up-and-down swipe scrolls the day until it
  // reaches an end, then the page takes over.
  viewport.addEventListener("wheel", (event) => {
    if (vertical) {
      const before = offset;
      setOffset(offset + event.deltaY);
      if (offset !== before) event.preventDefault();
      return;
    }
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    setOffset(offset + event.deltaX);
  }, { passive: false });

  orientButton.addEventListener("click", () => {
    vertical = !vertical;
    orientButton.replaceChildren(iconEl(vertical ? "splitCols" : "splitRows"));
    orientButton.setAttribute("aria-label", vertical ? "Show the day across" : "Show the day down");
    closeDetails();
    drawGrid();
    render();
    showNow();
  });

  function render() {
    const lanes = assignLanes(events);
    for (const [id, node] of nodes) {
      if (!events.some((e) => e.id === id)) { node.remove(); nodes.delete(id); }
    }
    events.forEach((event) => {
      let node = nodes.get(event.id);
      if (!node) {
        node = el("div", "cev");
        node.dataset.id = event.id;
        node.style.setProperty("--c", CALENDARS[event.calendar]);
        node.append(el("span", "cev-title", event.title), el("span", "cev-time"), el("i", "grip r"));
        nodes.set(event.id, node);
        track.appendChild(node);
      }
      const lane = lanes.get(event.id);
      node.querySelector(".cev-time").textContent = formatTime(event.start);
      if (vertical) {
        // Events at the same time share the width side by side.
        const columns = 1 + Math.max(...events
          .filter((e) => e.start < event.start + event.len && event.start < e.start + e.len)
          .map((e) => lanes.get(e.id)));
        const columnWidth = (track.clientWidth - GUTTER - 2) / columns;
        const height = Math.max(14, minutesToPt(event.len) - 2);
        node.hidden = false;
        node.style.left = `${GUTTER + 1 + lane * columnWidth}px`;
        node.style.width = `${columnWidth - 2}px`;
        node.style.top = `${minutesToPt(event.start) + 1}px`;
        node.style.height = `${height}px`;
        node.classList.toggle("narrow", height <= 30);
      } else {
        const width = Math.max(4, minutesToPt(event.len) - 2);
        node.hidden = lane >= LANES;
        node.style.left = `${minutesToPt(event.start) + 1}px`;
        node.style.width = `${width}px`;
        node.style.top = `${HOUR_ROW + lane * (LANE_H + LANE_GAP)}px`;
        node.style.height = "";
        node.classList.toggle("narrow", width <= 48);
      }
      node.classList.toggle("current", event.start <= CAL_NOW && CAL_NOW < event.start + event.len);
    });
    resetLink.hidden = events.length === starting().length;
  }

  // Press, drag and release, as the app does it: within 12pt of the end
  // edge resizes, like Google Calendar; anywhere else moves the whole
  // event. The end is the right edge across, the bottom edge down.
  const along = (event) => (vertical ? event.clientY : event.clientX);
  function hit(event) {
    const node = event.target.closest(".cev");
    if (!node) return null;
    const rect = node.getBoundingClientRect();
    const size = vertical ? node.offsetHeight : node.offsetWidth;
    const pos = (along(event) - (vertical ? rect.top : rect.left)) / ((vertical ? rect.height : rect.width) / size);
    const edges = size > EDGE_GRAB * 3;
    const mode = edges && pos >= size - EDGE_GRAB ? "end" : "move";
    return { node, id: node.dataset.id, mode };
  }

  track.addEventListener("pointermove", (event) => {
    if (track.hasPointerCapture(event.pointerId)) return;
    const found = hit(event);
    track.style.cursor = !found ? "default" : found.mode === "move" ? "grab" : vertical ? "ns-resize" : "ew-resize";
  });

  track.addEventListener("pointerdown", (down) => {
    if (down.button !== 0) return;
    const found = hit(down);
    if (!found) {
      startCreating(down);
      return;
    }
    const origin = events.find((e) => e.id === found.id);
    const before = events;
    const rect = track.getBoundingClientRect();
    const scale = vertical ? rect.height / track.offsetHeight : rect.width / TRACK_WIDTH;
    const hourPt = vertical ? V_HOUR : HOUR_PT;
    let moved = false;
    track.setPointerCapture(down.pointerId);

    const onMove = (move) => {
      const delta = along(move) - along(down);
      if (!moved && Math.abs(delta) < DRAG_THRESHOLD) return;
      moved = true;
      found.node.classList.add("dragging");
      if (found.mode === "move") track.style.cursor = "grabbing";
      const minutes = (delta / scale / hourPt) * 60;
      events = events.map((e) => (e.id === found.id ? dragged(origin, found.mode, minutes) : e));
      render();
    };
    const onEnd = () => {
      track.removeEventListener("pointermove", onMove);
      track.removeEventListener("pointerup", onEnd);
      track.removeEventListener("pointercancel", onEnd);
      found.node.classList.remove("dragging");
      if (!moved) { openDetails(found.id); return; }
      const after = events.find((e) => e.id === found.id);
      if (after.start === origin.start && after.len === origin.len) return;
      remember(before, after.len === origin.len
        ? `Moved to ${formatTime(after.start)}`
        : `Now ${formatTime(after.start)} – ${formatTime(after.start + after.len)}`);
    };
    track.addEventListener("pointermove", onMove);
    track.addEventListener("pointerup", onEnd);
    track.addEventListener("pointercancel", onEnd);
  });

  function button(className, iconName, label) {
    const node = el("button", className);
    node.type = "button";
    node.append(iconEl(iconName));
    if (label) node.append(el("span", "", label));
    return node;
  }

  function openDetails(id) {
    const event = events.find((e) => e.id === id);
    if (!event) return;
    const card = el("div", "card");
    card.style.setProperty("--c", CALENDARS[event.calendar]);

    const titles = el("div");
    titles.append(el("div", "card-title", event.title),
      el("div", "card-time", `Wed, Nov 11 · ${formatTime(event.start)} – ${formatTime(event.start + event.len)}`));
    const close = button("card-close", "x");
    close.setAttribute("aria-label", "Close");
    close.addEventListener("click", closeDetails);
    const head = el("div", "card-head");
    head.append(el("span", "card-bar"), titles, close);

    const line = el("div", "card-line");
    line.append(iconEl("calSmall"), el("span", "", event.calendar));
    const openButton = button("pill open", "openApp", "Open in Calendar");
    openButton.title = "Opens the event in Calendar on your Mac";
    const remove = button("pill delete", "trash", "Delete");
    let confirmTimer = null;
    remove.addEventListener("click", () => {
      if (!remove.classList.contains("confirm")) {
        remove.classList.add("confirm");
        remove.lastChild.textContent = "Tap again to delete";
        confirmTimer = setTimeout(() => {
          remove.classList.remove("confirm");
          remove.lastChild.textContent = "Delete";
        }, DELETE_CONFIRM_MS);
        return;
      }
      clearTimeout(confirmTimer);
      remember(events, `Deleted ${event.title}`);
      events = events.filter((e) => e.id !== id);
      closeDetails();
      render();
    });
    const actions = el("div", "card-actions");
    actions.append(openButton, remove);
    const body = el("div", "card-body");
    body.append(line, actions);

    card.append(head, body);
    overlay.replaceChildren(card);
    overlay.hidden = false;
  }

  function closeDetails() {
    overlay.hidden = true;
    overlay.replaceChildren();
    hideGhost();
  }

  // ---- New events: drag on an empty spot, or type one after + ----

  let ghost = null;
  function showGhost(start, len) {
    if (!ghost) {
      ghost = el("div", "cal-ghost");
      track.appendChild(ghost);
    }
    if (vertical) {
      ghost.style.cssText = `left:${GUTTER + 1}px;width:${track.clientWidth - GUTTER - 2}px;top:${minutesToPt(start)}px;height:${Math.max(14, minutesToPt(len) - 1)}px`;
    } else {
      ghost.style.cssText = `left:${minutesToPt(start) + 1}px;width:${Math.max(4, minutesToPt(len) - 2)}px;top:${HOUR_ROW}px;height:${LANES * (LANE_H + LANE_GAP) - LANE_GAP}px`;
    }
    ghost.textContent = `${formatTime(start)} – ${formatTime(start + len)}`;
  }
  function hideGhost() {
    if (ghost) ghost.remove();
    ghost = null;
  }

  /// Minutes into the demo's day under the pointer.
  function minutesAt(event) {
    const rect = track.getBoundingClientRect();
    const along = vertical
      ? (event.clientY - rect.top) / (rect.height / track.offsetHeight)
      : (event.clientX - rect.left) / (rect.width / TRACK_WIDTH);
    return clamp((along / (vertical ? V_HOUR : HOUR_PT)) * 60, 0, CAL_SPAN);
  }

  function startCreating(down) {
    closeDetails();
    const anchor = clamp(Math.floor(minutesAt(down) / SNAP) * SNAP, 0, CAL_SPAN - SNAP);
    let span = { start: anchor, len: SNAP };
    let moved = false;
    track.setPointerCapture(down.pointerId);
    const onMove = (move) => {
      const delta = vertical ? move.clientY - down.clientY : move.clientX - down.clientX;
      if (!moved && Math.abs(delta) < DRAG_THRESHOLD) return;
      moved = true;
      const at = snap(minutesAt(move));
      const start = Math.min(anchor, at);
      const end = Math.min(Math.max(anchor + SNAP, at), CAL_SPAN);
      span = { start, len: end - start };
      showGhost(span.start, span.len);
    };
    const onEnd = () => {
      track.removeEventListener("pointermove", onMove);
      track.removeEventListener("pointerup", onEnd);
      track.removeEventListener("pointercancel", onEnd);
      // A click makes an hour, like Google Calendar.
      if (!moved) span = { start: anchor, len: Math.min(60, CAL_SPAN - anchor) };
      showGhost(span.start, span.len);
      openNewEvent(span.start, span.len);
    };
    track.addEventListener("pointermove", onMove);
    track.addEventListener("pointerup", onEnd);
    track.addEventListener("pointercancel", onEnd);
  }

  function addEvent(title, start, len) {
    remember(events, `Added ${title}`);
    events = [...events, { id: `new-${Date.now()}`, title, calendar: "Personal", start, len }];
    closeDetails();
    render();
  }

  function newCard(placeholder) {
    const card = el("div", "card");
    card.style.setProperty("--c", CALENDARS.Personal);
    const input = el("input", "card-input");
    input.type = "text";
    input.placeholder = placeholder;
    const close = button("card-close", "x");
    close.setAttribute("aria-label", "Close");
    close.addEventListener("click", closeDetails);
    const head = el("div", "card-head");
    head.append(el("span", "card-bar"), input, close);
    input.addEventListener("keydown", (key) => { if (key.key === "Escape") closeDetails(); });
    return { card, input, head };
  }

  function openNewEvent(start, len) {
    const { card, input, head } = newCard("Add title");
    const line = el("div", "card-line");
    line.append(iconEl("calSmall"), el("span", "", `Wed, Nov 11 · ${formatTime(start)} – ${formatTime(start + len)} · Personal`));
    const save = button("pill save", "", "Save");
    const commit = () => addEvent(input.value.trim() || "New event", start, len);
    save.addEventListener("click", commit);
    input.addEventListener("keydown", (key) => { if (key.key === "Enter") commit(); });
    const body = el("div", "card-body");
    const actions = el("div", "card-actions");
    actions.append(save);
    body.append(line, actions);
    card.append(head, body);
    overlay.replaceChildren(card);
    overlay.hidden = false;
    input.focus({ preventScroll: true });
  }

  function openQuickAdd() {
    closeDetails();
    const { card, input, head } = newCard("Lunch with Sam 6pm");
    const preview = el("span", "card-preview", "Type a time, like 3pm or 6-7pm");
    const add = button("pill save", "", "Add");
    add.disabled = true;
    let parsed = null;
    input.addEventListener("input", () => {
      parsed = parseQuickAdd(input.value);
      add.disabled = !parsed;
      preview.textContent = parsed
        ? `${parsed.title} · Wed, Nov 11 · ${formatTime(parsed.start)} – ${formatTime(parsed.start + parsed.len)} · Personal`
        : "Type a time, like 3pm or 6-7pm";
      preview.classList.toggle("ready", Boolean(parsed));
    });
    const commit = () => { if (parsed) addEvent(parsed.title, parsed.start, parsed.len); };
    add.addEventListener("click", commit);
    input.addEventListener("keydown", (key) => { if (key.key === "Enter") commit(); });
    const body = el("div", "card-body");
    const actions = el("div", "card-actions");
    actions.append(add);
    body.append(preview, actions);
    card.append(head, body);
    overlay.replaceChildren(card);
    overlay.hidden = false;
    input.focus({ preventScroll: true });
  }

  root.querySelector("[data-cal-add]").addEventListener("click", openQuickAdd);

  overlay.addEventListener("click", (event) => { if (event.target === overlay) closeDetails(); });
  resetLink.addEventListener("click", () => {
    events = starting();
    history = [];
    showToast();
    closeDetails();
    render();
  });
  render();
}

// ---------- Shelf ----------

function setUpShelf(story, notch) {
  const zone = story.querySelector("[data-shelf-zone]");
  const itemsBox = story.querySelector("[data-shelf-items]");
  const files = [...story.querySelectorAll("[data-file]")];
  const shelved = [];
  let selected = null;

  files.forEach((file) => {
    file.addEventListener("dragstart", (event) => event.dataTransfer.setData("text/plain", file.dataset.file));
    file.addEventListener("click", () => add(file.dataset.file));
  });

  function add(id) {
    if (shelved.includes(id) || !files.some((file) => file.dataset.file === id)) return;
    shelved.push(id);
    render();
  }

  function render() {
    itemsBox.replaceChildren();
    files.forEach((file) => { file.hidden = shelved.includes(file.dataset.file); });
    shelved.forEach((id) => {
      const file = files.find((f) => f.dataset.file === id);
      const source = file.querySelector("[data-i]");
      const name = file.textContent.trim();
      const item = el("div", `shelf-item${selected === id ? " selected" : ""}`);
      const glyph = iconEl(source.dataset.i);
      glyph.style.color = source.style.color;
      const remove = el("button", "x");
      remove.type = "button";
      remove.setAttribute("aria-label", `Remove ${name}`);
      remove.append(iconEl("x"));
      remove.addEventListener("click", (event) => {
        event.stopPropagation();
        shelved.splice(shelved.indexOf(id), 1);
        render();
      });
      item.addEventListener("click", () => { selected = selected === id ? null : id; render(); });
      item.append(glyph, el("span", "", name), remove);
      itemsBox.appendChild(item);
    });
    zone.classList.toggle("has-items", shelved.length > 0);
  }

  notch.addEventListener("dragover", (event) => { event.preventDefault(); notch.classList.add("drop-target"); });
  notch.addEventListener("dragleave", () => notch.classList.remove("drop-target"));
  notch.addEventListener("drop", (event) => {
    event.preventDefault();
    notch.classList.remove("drop-target");
    add(event.dataTransfer.getData("text/plain"));
  });
  render();
}

// ---------- Clipboard ----------

function setUpClipboard(root) {
  const list = root.querySelector("[data-clip-list]");
  const undoButton = root.querySelector("[data-clip-undo]");
  const clearButton = root.querySelector("[data-clip-clear]");
  const KIND_ICON = { text: "docText", link: "link", file: "docText" };
  let items = [
    { id: 1, kind: "text", title: "Meet at 6 by the north entrance", sub: "Text · 2 min ago" },
    { id: 2, kind: "link", title: "getchora.vercel.app", sub: "Link · 9 min ago" },
    { id: 3, kind: "image", title: "Screenshot 2026-11-11 at 3.58 PM", sub: "Image · 14 min ago" },
    { id: 4, kind: "file", title: "Notes.pdf", sub: "File · 1 hr ago" },
    { id: 5, kind: "text", title: "git push fork HEAD:main", sub: "Text · 2 hr ago" },
  ];
  let previous = null;
  let copiedId = null;
  let confirmTimer = null;

  function row(item) {
    const node = el("div", `clip-row${copiedId === item.id ? " copied" : ""}`);
    const thumb = el("span", `clip-thumb${item.kind === "image" ? " image" : ""}`);
    if (item.kind !== "image") thumb.append(iconEl(KIND_ICON[item.kind]));
    const text = el("div", "clip-text");
    text.append(el("div", "clip-title", item.title), el("div", "clip-sub", item.sub));
    node.append(thumb, text);
    if (copiedId === item.id) {
      const badge = el("span", "clip-copied");
      badge.append(el("span", "", "Copied"), iconEl("check"));
      node.append(badge);
    }
    const trash = el("button", "clip-trash");
    trash.type = "button";
    trash.setAttribute("aria-label", `Delete ${item.title}`);
    trash.append(iconEl("trash"));
    trash.addEventListener("click", (event) => {
      event.stopPropagation();
      previous = items;
      items = items.filter((i) => i.id !== item.id);
      render();
    });
    node.append(trash);
    // Clicking a row copies it again, for real if it's text.
    node.addEventListener("click", () => {
      if (item.kind !== "image") navigator.clipboard?.writeText(item.title).catch(() => {});
      copiedId = item.id;
      render();
      setTimeout(() => { if (copiedId === item.id) { copiedId = null; render(); } }, 1000);
    });
    return node;
  }

  function render() {
    list.replaceChildren(...items.map(row));
    if (!items.length) {
      const empty = el("div", "clip-empty");
      empty.append(iconEl("clipboard"), el("span", "", "Nothing copied yet"));
      list.append(empty);
    }
    undoButton.classList.toggle("on", previous !== null);
  }

  undoButton.addEventListener("click", () => {
    if (!previous) return;
    items = previous;
    previous = null;
    render();
  });
  // A second tap within two seconds actually clears, like the app.
  clearButton.addEventListener("click", () => {
    if (!items.length) return;
    if (clearButton.textContent !== "Confirm") {
      clearButton.textContent = "Confirm";
      confirmTimer = setTimeout(() => { clearButton.textContent = "Delete All"; }, 2000);
      return;
    }
    clearTimeout(confirmTimer);
    clearButton.textContent = "Delete All";
    previous = items;
    items = [];
    render();
  });
  render();
}
