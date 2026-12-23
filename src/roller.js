// The live coin. It lands beside the headline, rolls down the right edge of the
// window as you scroll, and turns the page over when it is flipped.
import { Quaternion, Vector3 } from "three";
import { createMint } from "./coin.js";

const PI = Math.PI;
const TAU = PI * 2;
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const wrap = (a) => a - TAU * Math.round(a / TAU);

export async function createRoller({ purse, canvas, slot, dies, die, side, reduced, onFlip }) {
  const mint = await createMint(canvas, { size: innerWidth < 700 ? 512 : 1024 });
  if (!mint) return null;

  const shadow = purse.querySelector(".purse-shadow");
  const root = document.documentElement;
  root.classList.add("has-coin");

  let worn = null;
  const wear = (id) => {
    worn = id;
    mint.wear(dies[id]);
  };

  /* ---------- where the coin sits ---------- */
  const place = { hero: 0, dock: 0, slotX: 0, slotY: 0, wall: 0, leave: 1, from: 0, to: 0, travel: 0, bar: 0, end: 1 };
  let buffer = "";
  function measure() {
    const s = slot.getBoundingClientRect();
    place.hero = purse.offsetWidth;
    place.dock = parseFloat(getComputedStyle(root).getPropertyValue("--coin-dock"));
    place.slotX = s.left + s.width / 2;
    place.slotY = s.top + scrollY + s.height / 2;
    place.leave = innerHeight * 0.62;
    // The coin keeps to the empty margin, so it never covers a figure. How far down
    // the edge it has rolled is how far down the page you are. A narrow window has
    // no margin, so there it turns in the bottom corner instead.
    const r = place.dock / 2;
    const narrow = matchMedia("(max-width: 860px)").matches;
    place.bar = document.querySelector(".bar").offsetHeight;
    place.wall = root.clientWidth - r - 12;
    place.to = innerHeight - r - 12;
    place.from = narrow ? place.to : place.bar + r;
    place.travel = narrow ? innerHeight : place.to - place.from;
    place.end = Math.max(1, root.scrollHeight - innerHeight);
    buffer = "";
    wake();
  }

  /* ---------- how it moves ---------- */
  let flip = side === "sources" ? PI : 0;
  let righting = 0;
  let toss = null;
  let wobble = null;
  let strike = null;
  let held = null;
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };

  function throwTo(target, { dur = 950, lift = 1, drop = 0 } = {}) {
    if (reduced) {
      flip = target;
      return wake();
    }
    toss = { at: performance.now(), dur, from: flip, to: target, lift, drop };
    wobble = null;
    wake();
  }

  function restrike(id) {
    const was = strike?.id ?? worn;
    if (id === was) return;
    // No show for a change nobody can see: the face on view says the same thing.
    const face = Math.abs(Math.round((toss ? toss.to : flip) / PI)) % 2 ? "back" : "front";
    const same = String(dies[id][face].lines) === String(dies[was][face].lines);
    if (reduced || (same && !strike)) {
      wear(id);
      return wake();
    }
    // A coin already mid-spin just gets the newer die before it comes round.
    if (strike && !strike.done) strike.id = id;
    else strike = { at: performance.now(), dur: 720, id, done: false };
    wake();
  }

  const q = new Quaternion();
  const part = new Quaternion();
  const axis = new Vector3();
  const turnBy = (v, a) => q.multiply(part.setFromAxisAngle(v, a));

  let raf = 0;
  let before = 0;
  let seenScroll = -1;
  let scrolledAt = 0;
  function wake() {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - before) / 1000 || 0.016);
    before = now;
    let busy = false;

    const y = scrollY;
    if (y !== seenScroll) {
      seenScroll = y;
      scrolledAt = now;
      busy = true;
    }

    let lift = 0;
    let drop = 0;
    if (toss) {
      const p = clamp((now - toss.at) / toss.dur);
      flip = mix(toss.from, toss.to, 1 - (1 - p) ** 1.7);
      lift = Math.sin(PI * p ** 0.8) * toss.lift;
      drop = (1 - p) ** 2 * toss.drop;
      if (p === 1) {
        flip = toss.to;
        toss = null;
        wobble = { at: now };
      }
      busy = true;
    }

    let spin = 0;
    if (strike) {
      const p = clamp((now - strike.at) / strike.dur);
      spin = TAU * smooth(p);
      if (!strike.done && spin >= PI / 2) {
        wear(strike.id);
        strike.done = true;
      }
      if (p === 1) strike = null;
      busy = true;
    }

    const e = smooth(clamp(y / place.leave));
    const done = clamp(y / place.end);
    const docked = e === 1;
    const r = place.dock / 2;

    let roll = ((done * place.travel) / r) * e + righting;
    if (reduced) roll = 0;
    else if (now - scrolledAt > 160) {
      // Left alone, it stands its number upright again.
      const off = wrap(roll);
      const step = off * (1 - Math.exp(-dt * 8));
      righting -= Math.abs(off) < 0.004 ? off : step;
      roll -= Math.abs(off) < 0.004 ? off : step;
      if (Math.abs(off) >= 0.004) busy = true;
    } else busy = true;

    tilt.x += (tilt.tx - tilt.x) * (1 - Math.exp(-dt * 7));
    tilt.y += (tilt.ty - tilt.y) * (1 - Math.exp(-dt * 7));
    if (Math.abs(tilt.tx - tilt.x) + Math.abs(tilt.ty - tilt.y) > 0.002) busy = true;

    q.identity();
    // Large, it rests at a slight lean so the metal has something to reflect.
    const lean = reduced ? 1 : 1 - e;
    turnBy(Y, tilt.x - 0.2 * lean);
    turnBy(X, tilt.y - 0.1 * lean);
    if (wobble) {
      // A spinning coin rattles faster as it lies down.
      const s = clamp((now - wobble.at) / 900);
      const phi = TAU * (1.1 * s + 2.4 * s * s);
      turnBy(axis.set(Math.cos(phi), Math.sin(phi), 0), 0.36 * (1 - s) ** 2.2);
      if (s === 1) wobble = null;
      busy = true;
    }
    turnBy(Z, roll);
    turnBy(Y, spin);
    turnBy(X, flip);
    mint.body.group.quaternion.copy(q);

    const size = mix(place.hero, place.dock, e) * (1 + lift * mix(0.16, 0.5, e));
    const px = mix(place.slotX, place.wall, e);
    // On its way out of the opening it slides along under the bar, never over the buttons.
    const rest = Math.max(place.bar + size / 2, mix(place.slotY - y, mix(place.from, place.to, done), e));
    const py = rest - lift * place.dock * e * 0.9 - drop * innerHeight;
    const k = size / place.hero;
    purse.style.transform = `translate3d(${(px - place.hero / 2).toFixed(2)}px, ${(py - place.hero / 2).toFixed(2)}px, 0) scale(${k.toFixed(4)})`;
    purse.style.setProperty("--k", k.toFixed(3));
    const [wide, tall] = [spin, flip].map((a) => mix(0.2, 1, Math.abs(Math.cos(a))));
    shadow.style.transform = `translateY(${(lift * 22 + drop * 60).toFixed(1)}%) scale(${(wide * (1 + lift * 0.1)).toFixed(3)}, ${tall.toFixed(3)})`;
    shadow.style.opacity = (mix(0.8, 0.6, e) * (1 - lift * 0.5) * (1 - clamp(drop * 2))).toFixed(3);
    purse.classList.toggle("can-drag", e === 0);

    // The rolling coin is small, so it gets a small drawing buffer.
    const want = docked ? `${Math.ceil(place.dock * 2.4)}` : `${Math.ceil(place.hero * 1.5)}`;
    if (want !== buffer) {
      buffer = want;
      mint.setSize(Number(want), Math.min(devicePixelRatio, docked ? 2 : 1.75));
    }
    mint.render();
    if (busy || held) wake();
  }

  /* ---------- hands on ---------- */
  let suppressClick = false;
  addEventListener("scroll", wake, { passive: true });
  addEventListener(
    "pointermove",
    (ev) => {
      if (reduced || ev.pointerType === "touch") return;
      const b = purse.getBoundingClientRect();
      const reach = Math.max(b.width * 1.4, 260);
      tilt.tx = clamp((ev.clientX - b.left - b.width / 2) / reach, -1, 1) * 0.26;
      tilt.ty = clamp((ev.clientY - b.top - b.height / 2) / reach, -1, 1) * 0.26;
      wake();
    },
    { passive: true },
  );
  purse.addEventListener("pointerdown", (ev) => {
    suppressClick = false;
    if (reduced || ev.pointerType === "touch" || ev.button !== 0 || !purse.classList.contains("can-drag") || toss) return;
    held = { y: ev.clientY, last: ev.clientY, t: ev.timeStamp, v: 0, from: flip, moved: 0 };
    purse.setPointerCapture(ev.pointerId);
    purse.classList.add("is-held");
    wake();
  });
  purse.addEventListener("pointermove", (ev) => {
    if (!held) return;
    const turnPerPx = 2 / place.hero;
    held.v = mix(held.v, ((ev.clientY - held.last) * turnPerPx) / Math.max(1, ev.timeStamp - held.t), 0.5);
    held.last = ev.clientY;
    held.t = ev.timeStamp;
    held.moved = Math.max(held.moved, Math.abs(ev.clientY - held.y));
    flip = held.from + (ev.clientY - held.y) * turnPerPx;
  });
  const release = () => {
    if (!held) return;
    const { v, moved, from } = held;
    held = null;
    purse.classList.remove("is-held");
    if (moved < 6) {
      flip = from;
      return;
    }
    suppressClick = true;
    const target = Math.round((flip + clamp(v * 420, -5 * PI, 5 * PI)) / PI) * PI;
    const turns = Math.abs(target - flip) / PI;
    throwTo(target, { dur: 420 + turns * 170, lift: Math.min(1, turns * 0.35) });
    const landed = Math.abs(Math.round(target / PI)) % 2 ? "sources" : "figures";
    onFlip(landed);
  };
  purse.addEventListener("pointerup", release);
  purse.addEventListener("pointercancel", release);
  purse.addEventListener("click", () => {
    if (suppressClick) return (suppressClick = false);
    onFlip(null);
  });

  addEventListener("resize", measure);
  new ResizeObserver(measure).observe(document.getElementById("main"));

  wear(die);
  measure();
  if (!reduced) {
    const rest = flip;
    flip = rest - 6 * PI;
    throwTo(rest, scrollY < place.leave * 0.4 ? { dur: 1250, lift: 0.9, drop: 0.75 } : { dur: 900 });
  }
  // Strike the other dies while nothing is moving, so changing tool never stalls.
  const spare = Object.values(dies).map((d) => d.front);
  const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 200));
  setTimeout(function next() {
    const spec = spare.pop();
    if (!spec) return;
    idle(() => {
      mint.prepare(spec);
      setTimeout(next, 80);
    });
  }, 2400);

  return {
    restrike,
    flipTo(next) {
      const now = toss ? toss.to : Math.round(flip / PI) * PI;
      const showing = Math.abs(Math.round(now / PI)) % 2 ? "sources" : "figures";
      if (showing !== next) throwTo(now + 3 * PI);
    },
  };
}
