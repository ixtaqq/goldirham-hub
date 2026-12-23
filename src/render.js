// Turns src/data.js into HTML at build time (see vite.config.js), so every
// figure is in the page source before any script runs.
import { PRODUCTS, ASSETS, STACK_STAGES, STACK_HEADLINES, LENS_STEPS, LENS_FIELDS, LENS_DAYS, LENS_BACKTEST, FILINGS_TOOLS, FILINGS_RESULTS, FILINGS_TICKERS, REPOS, RULES } from "./data.js";
import { START_WEIGHTS, blendOf, rankAssets } from "./rank.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const each = (list, fn) => list.map(fn).join("\n");
const defs = (list) => each(list, ([term, text]) => `<div><dt>${esc(term)}</dt><dd>${text}</dd></div>`);

/* ---------- opening ---------- */
const toolsFront = () => each(PRODUCTS, (p) => `<li data-tool="${p.id}"><a href="${p.href}">${p.name}</a><span class="num">${p.figure} ${esc(p.unit)}</span><span class="small quiet">${esc(p.path)}</span></li>`);
const toolsBack = () => each(PRODUCTS, (p) => `<li data-tool="${p.id}">${p.repo ? `<a href="${p.repo}">${p.name} on GitHub</a>` : `<b>${p.name}, private</b>`}<span class="small">${p.figure}: ${esc(p.source)}</span></li>`);

/* ---------- Insight ---------- */
const ranked = rankAssets(ASSETS, START_WEIGHTS);
const weights = () =>
  each(
    [["upside", "Upside"], ["safety", "Safety"], ["ai", "AI exposure"]],
    ([key, label]) => `<div class="weight"><label for="w-${key}">${label}</label><output for="w-${key}" id="o-${key}">${START_WEIGHTS[key]}</output><input type="range" id="w-${key}" name="${key}" min="0" max="5" step="1" value="${START_WEIGHTS[key]}" /></div>`,
  );
const board = () =>
  each(ranked, (a, i) => {
    const blend = blendOf(a, START_WEIGHTS).toFixed(2);
    return `<li data-symbol="${a.symbol}" style="--c:${Math.floor(i / 13)};--r:${i % 13};--b:${blend}"><span class="place num">${i + 1}</span><span class="sym">${a.symbol}</span><span class="who">${esc(a.name)}</span><span class="blend num">${blend}</span></li>`;
  });
const scores = () =>
  each(
    ranked,
    (a) => `<tr role="row" data-symbol="${a.symbol}"><th role="rowheader" scope="row">${a.symbol}</th>${[a.upside, a.safety, a.ai].map((v) => `<td role="cell">${v.toFixed(1)}</td>`).join("")}<td role="cell">${blendOf(a, START_WEIGHTS).toFixed(2)}</td></tr>`,
  );

/* ---------- Stack ---------- */
const run = () =>
  each(STACK_HEADLINES, ([text, score, fate]) => {
    const why = fate === "kept" ? "" : fate === "dropped" ? `Scored ${score}. Under 4 is dropped.` : "A repeat, dropped before scoring.";
    return `<li${why ? ' class="is-out"' : ""}><span class="score">${score ?? ""}</span><span><span class="head">${esc(text)}</span>${why ? `<span class="why">${why}</span>` : ""}</span></li>`;
  });
const stages = () => each(STACK_STAGES, ([name, desc, , src]) => `<li><h3>${name}</h3><p>${esc(desc)}</p><p class="small quiet">${esc(src)}</p></li>`);

/* ---------- Lens ---------- */
const steps = () => each(LENS_STEPS, ([name], i) => `<li><button type="button" data-step="${i}" aria-pressed="false">${name}</button></li>`);
const ladder = () => {
  const field = Object.fromEntries(LENS_FIELDS.map((f) => [f[0], f]));
  const [low, high] = [90.4, 106.4]; // the stop sits at the left edge; the right edge leaves room for the last label
  const at = (v) => (((v - low) / (high - low)) * 100).toFixed(2);
  const [stop, entry, , t2] = ["stop", "entry", "t1", "t2"].map((k) => Number(field[k][2]));
  return `<span class="path risk" style="--x:${at(stop)};--to:${at(entry)}"></span><span class="path" style="--x:${at(entry)};--to:${at(t2)}"></span>
    ${each(["stop", "entry", "t1", "t2"], (k) => `<div class="level" style="--x:${at(Number(field[k][2]))}"><b>${field[k][2]}</b><span>${field[k][1]}</span></div>`)}`;
};
const fields = () => defs(LENS_FIELDS.map(([, label, value, src]) => [`${label}: ${value}`, esc(src)]));
const days = () => each(LENS_DAYS, ([n, kind, date, what]) => `<li><b>${n}</b><span>${what}</span><span class="small quiet">${kind}<br />${date}</span></li>`);
const backtest = () => each(LENS_BACKTEST, (b) => `<li><b>${b.figure}</b><span>${b.unit}</span></li>`);
const ranges = () => {
  const [low, high] = [-0.3, 0.6];
  const at = (v) => (((v - low) / (high - low)) * 100).toFixed(2);
  const signed = (v) => `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(2)}R`;
  return each(
    LENS_BACKTEST,
    (b) => `<div class="range"><p><b>${b.name}, ${b.figure}</b></p><div class="plot" aria-hidden="true"><i class="zero" style="--x:${at(0)}"></i><i class="bar-line" style="--x:${at(b.low)};--to:${at(b.high)}"></i><i class="dot" style="--x:${at(b.mean)}"></i></div><p class="small">${b.rangeName}: ${signed(b.low)} to ${signed(b.high)}. ${b.basis}</p></div>`,
  );
};

/* ---------- Filings ---------- */
const results = () =>
  each(FILINGS_RESULTS, ([metric, value, target, met, note]) => `<tr><td>${esc(value)}${note ? ` <small>${note}</small>` : ""}</td><td>${metric}</td><td><span class="label">Target </span>${target}</td><td>${met ? "Met" : "Missed"}</td></tr>`);
const mcpTools = () => defs(FILINGS_TOOLS.map(([name, text]) => [name, esc(text)]));
const tickers = () => FILINGS_TICKERS.join(", ");

/* ---------- Code + end ---------- */
const rules = () => each(RULES, ([head, body]) => `<li><b>${head}</b><p>${esc(body)}</p></li>`);
const repos = () => each(REPOS, ([name, built, checks, href]) => `<li><h3>${href ? `<a href="${href}">${name}</a>` : `${name}, private`}</h3><p>${esc(built)}</p><p class="small quiet">${esc(checks)}</p></li>`);
const doors = () => each(PRODUCTS, (p) => `<li><a href="${p.href}" data-tool="${p.id}">Open ${p.name}</a></li>`);
const doorsBack = () => each(PRODUCTS, (p) => `<li>${p.repo ? `<a href="${p.repo}" data-tool="${p.id}">${p.repoName}</a>` : `<span class="quiet">${p.repoName}, private</span>`}</li>`);

export const SLOTS = { toolsFront, toolsBack, weights, board, scores, run, stages, steps, ladder, fields, days, backtest, ranges, results, mcpTools, tickers, rules, repos, doors, doorsBack };

export const fill = (html) =>
  html.replace(/<!--@(\w+)-->/g, (_, name) => {
    if (!SLOTS[name]) throw new Error(`index.html asks for an unknown slot: ${name}`);
    return SLOTS[name]();
  });
