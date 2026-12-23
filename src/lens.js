import { LENS_STEPS } from "./data.js";

const LAST = LENS_STEPS.length - 1;
const COMPUTED = 2;
const STATUS = ["Not checked yet.", "Verified.", "Verified, not sent.", "Verified, not sent.", "Posted at 07:01 MYT.", "Withdrawn: disputed_bar."];

export function initLens({ reduced }) {
  const morning = document.querySelector("#morning");
  const steps = [...document.querySelectorAll("#steps button")];
  let step = LAST;
  let timer = 0;

  function set(i) {
    step = i;
    morning.toggleAttribute("data-levels", i >= COMPUTED);
    morning.toggleAttribute("data-withdrawn", i === LAST);
    steps.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
    document.querySelector("#step-text").textContent = LENS_STEPS[i][1];
    document.querySelector("#status").textContent = STATUS[i];
    document.querySelector("#ratio").hidden = i < COMPUTED;
  }
  const stop = () => clearInterval(timer);
  function run() {
    stop();
    set(0);
    timer = setInterval(() => {
      set(step + 1);
      if (step >= LAST) stop();
    }, 1900);
  }

  steps.forEach((b, i) =>
    b.addEventListener("click", () => {
      stop();
      set(i);
    }),
  );
  document.querySelector("#replay").addEventListener("click", run);
  set(LAST);
  return { node: morning, arrive: reduced ? () => {} : run };
}
