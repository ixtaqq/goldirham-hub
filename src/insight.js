import { ASSETS } from "./data.js";
import { START_WEIGHTS, blendOf, rankAssets, formulaOf } from "./rank.js";

const $ = (sel) => document.querySelector(sel);

export function initInsight() {
  const weights = { ...START_WEIGHTS };
  const board = $("#board");
  const body = $("#scores tbody");
  const items = new Map([...board.children].map((el) => [el.dataset.symbol, el]));
  const rows = new Map([...body.children].map((el) => [el.dataset.symbol, el]));

  function rank() {
    const nothing = weights.upside + weights.safety + weights.ai === 0;
    board.hidden = nothing;
    $("#board-empty").hidden = !nothing;
    $("#blend-link").href = `https://goldirham-insight.vercel.app/?rank=custom&w=${weights.upside}-${weights.safety}-${weights.ai}`;
    if (nothing) {
      for (const row of rows.values()) row.lastElementChild.textContent = "none";
      $("#formula").textContent = "Every weight is at zero, so there is no blend.";
      return;
    }
    const ranked = rankAssets(ASSETS, weights);
    // Items are placed by index, so they slide to a new rank on their own. The
    // order in the page only changes once they have settled, for screen readers.
    ranked.forEach((a, i) => {
      const blend = blendOf(a, weights).toFixed(2);
      const el = items.get(a.symbol);
      el.style.setProperty("--c", Math.floor(i / 13));
      el.style.setProperty("--r", i % 13);
      el.style.setProperty("--b", blend);
      el.firstElementChild.textContent = i + 1;
      el.lastElementChild.textContent = blend;
      const row = rows.get(a.symbol);
      row.lastElementChild.textContent = blend;
      body.append(row);
    });
    clearTimeout(rank.timer);
    rank.timer = setTimeout(() => ranked.forEach((a) => board.append(items.get(a.symbol))), 700);
    $("#formula").textContent = `${ranked[0].symbol}: ${formulaOf(ranked[0], weights)}`;
  }

  for (const input of document.querySelectorAll("#weights input"))
    input.addEventListener("input", () => {
      weights[input.name] = Number(input.value);
      input.style.setProperty("--p", `${input.value * 20}%`);
      $(`#o-${input.name}`).textContent = input.value;
      rank();
    });
  $("#formula").textContent = `${rankAssets(ASSETS, weights)[0].symbol}: ${formulaOf(rankAssets(ASSETS, weights)[0], weights)}`;
}
