import { PRODUCTS, CODE_DIE } from "./data.js";
import { createLeaves, other } from "./turn.js";
import { initInsight } from "./insight.js";
import { initStack } from "./stack.js";
import { initLens } from "./lens.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

/* ---------- the page and its two sides ---------- */
const leaves = createLeaves({ reduced });
let roller = null;

function setPage(side, { instant = false } = {}) {
  root.dataset.side = side;
  leaves.all(side, { instant });
  roller?.flipTo(side);
  for (const b of $$("[data-side-to]")) b.setAttribute("aria-pressed", String(b.dataset.sideTo === side));
  $('meta[name="theme-color"]').content = side === "figures" ? "#ffffff" : "#e6e8ec";
  const url = new URL(location.href);
  if (side === "sources") url.searchParams.set("side", "sources");
  else url.searchParams.delete("side");
  history.replaceState(null, "", url);
}
for (const b of $$("[data-side-to]")) b.addEventListener("click", () => setPage(b.dataset.sideTo));
if (new URLSearchParams(location.search).get("side") === "sources") setPage("sources", { instant: true });

/* ---------- sections ---------- */
initInsight();
for (const show of [initStack({ reduced }), initLens({ reduced })]) {
  const seen = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      show.arrive();
    },
    { threshold: 0.35 },
  );
  seen.observe(show.node);
}

for (const b of $$("[data-qa]"))
  b.addEventListener("click", () => {
    for (const o of $$("[data-qa]")) o.setAttribute("aria-pressed", String(o === b));
    for (const qa of $$(".qa")) qa.hidden = qa.dataset.kind !== b.dataset.qa;
  });

$("#copy").addEventListener("click", async ({ currentTarget: b }) => {
  const label = "Copy for PowerShell";
  try {
    await navigator.clipboard.writeText($("#quickstart").textContent);
    b.textContent = "Copied";
  } catch {
    b.textContent = "Select the text to copy";
  }
  setTimeout(() => (b.textContent = label), 1800);
});

/* ---------- which section is on screen, and which number the coin wears ---------- */
// Beside the headline the coin is big enough for a unit or a file path. In the
// margin it is not, so there it carries the number alone, or "src" on the back.
const dies = { ...Object.fromEntries(PRODUCTS.map((p) => [p.id, p.die])), code: CODE_DIE };
for (const [id, { front }] of Object.entries(dies))
  dies[`${id}-small`] = { front: { lines: front.lines, small: true }, back: { lines: ["src"], small: true } };
const leafEls = $$("[data-leaf]");
let here = null;
let peek = null;
let peekTimer = 0;
const dieNow = () => (peek ?? here.dataset.die) + (here === leafEls[0] ? "" : "-small");
const wear = () => roller?.restrike(dieNow());

function locate() {
  const line = innerHeight * 0.42;
  const now = leafEls.findLast((el) => el.getBoundingClientRect().top <= line) ?? leafEls[0];
  if (now === here) return;
  here = now;
  const stop = leafEls.slice(0, leafEls.indexOf(now) + 1).findLast((el) => el.dataset.navStop)?.dataset.navStop;
  for (const a of $$("[data-nav]")) {
    if (a.dataset.nav === stop) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  }
  wear();
}
addEventListener("scroll", locate, { passive: true });
locate();

// Pointing at a tool puts that tool's figure on the coin.
for (const el of $$("[data-tool]")) {
  const on = () => {
    clearTimeout(peekTimer);
    peek = el.dataset.tool;
    wear();
  };
  const off = () => {
    clearTimeout(peekTimer);
    peekTimer = setTimeout(() => {
      peek = null;
      wear();
    }, 500);
  };
  el.addEventListener("pointerenter", (ev) => ev.pointerType !== "touch" && on());
  el.addEventListener("pointerleave", off);
  el.addEventListener("focusin", on);
  el.addEventListener("focusout", off);
}

/* ---------- the coin, loaded after the page is readable ---------- */
try {
  const { createRoller } = await import("./roller.js");
  roller = await createRoller({
    purse: $("#purse"),
    canvas: $("#coin"),
    slot: $("#coin-slot"),
    dies,
    die: dieNow(),
    side: root.dataset.side,
    reduced,
    onFlip: (side) => setPage(side ?? other(root.dataset.side)),
  });
} catch (err) {
  console.error("The coin could not be drawn, so the page shows a flat one.", err);
}
if (roller) {
  roller.flipTo(root.dataset.side);
  wear();
} else {
  root.classList.add("no-coin");
  for (const flat of $$(".coin-slot")) flat.addEventListener("click", () => setPage(other(root.dataset.side)));
}
