// Two-sided leaves. Each leaf holds a white face (figures) and a silver face
// (sources) in the same grid cell; turning swings one out and the other in.
export const other = (side) => (side === "figures" ? "sources" : "figures");

const SWING_OUT = "cubic-bezier(0.5, 0, 0.9, 0.55)";
// Lands past flat, then rocks to rest like the coin does.
const SWING_IN = "linear(0, 0.42 18%, 0.76 34%, 0.97 48%, 1.035 57%, 1.02 66%, 0.992 77%, 1.003 88%, 1)";

export function createLeaves({ reduced }) {
  const leaves = [...document.querySelectorAll("[data-leaf]")].map((el) => ({
    el,
    figures: el.querySelector(":scope > .front"),
    sources: el.querySelector(":scope > .back"),
    running: [],
    turnId: 0,
  }));

  const show = (leaf, side) => {
    leaf.el.dataset.side = side;
    leaf.figures.inert = side !== "figures";
    leaf.sources.inert = side !== "sources";
  };
  const rest = (leaf) => {
    leaf.el.classList.remove("is-turning");
    for (const a of leaf.running) a.cancel();
    leaf.running = [];
  };

  async function turn(leaf, side, { delay = 0, dir = 1 } = {}) {
    const id = ++leaf.turnId;
    rest(leaf);
    if (leaf.el.dataset.side === side) return;

    const box = leaf.el.getBoundingClientRect();
    const inView = box.bottom > 0 && box.top < innerHeight;
    const from = leaf[leaf.el.dataset.side];
    const to = leaf[side];
    if (!inView) return show(leaf, side);
    if (reduced) {
      show(leaf, side);
      to.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
      return;
    }

    // Swing about the middle of what is on screen, not the middle of a tall leaf.
    const mid = (Math.max(box.top, 0) + Math.min(box.bottom, innerHeight)) / 2 - box.top;
    const pose = (deg, light) => ({ transform: `perspective(1900px) rotateX(${deg}deg)`, transformOrigin: `50% ${mid}px`, filter: `brightness(${light})` });
    leaf.el.classList.add("is-turning");
    const out = from.animate([pose(0, 1), pose(-90 * dir, 0.86)], { duration: 260, delay, easing: SWING_OUT, fill: "both" });
    leaf.running.push(out);
    await out.finished.catch(() => {});
    if (id !== leaf.turnId) return;

    show(leaf, side);
    const back = to.animate([pose(90 * dir, 0.9), pose(0, 1)], { duration: 760, easing: SWING_IN, fill: "both" });
    leaf.running.push(back);
    out.cancel();
    await back.finished.catch(() => {});
    if (id === leaf.turnId) rest(leaf);
  }

  for (const leaf of leaves) show(leaf, "figures");

  for (const leaf of leaves)
    for (const button of leaf.el.querySelectorAll("[data-turn]"))
      button.addEventListener("click", async () => {
        const side = other(leaf.el.dataset.side);
        const top = leaf.el.getBoundingClientRect().top;
        if (top < -60) scrollTo({ top: scrollY + top, behavior: reduced ? "auto" : "smooth" });
        await turn(leaf, side);
        leaf[side].querySelector("[data-turn]")?.focus({ preventScroll: true });
      });

  return {
    all(side, { instant = false } = {}) {
      if (instant) return leaves.forEach((leaf) => show(leaf, side));
      let n = 0;
      const dir = side === "sources" ? 1 : -1;
      for (const leaf of leaves) {
        const box = leaf.el.getBoundingClientRect();
        const inView = box.bottom > 0 && box.top < innerHeight;
        turn(leaf, side, { delay: inView ? n++ * 110 : 0, dir });
      }
    },
  };
}
