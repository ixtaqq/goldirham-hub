// The Insight blend, shared by the build-time render and the live sliders.
export const START_WEIGHTS = { upside: 3, safety: 3, ai: 3 };

const total = (w) => w.upside + w.safety + w.ai;

export const blendOf = (a, w) => (total(w) === 0 ? null : (a.upside * w.upside + a.safety * w.safety + a.ai * w.ai) / total(w));

export const rankAssets = (assets, w) =>
  [...assets].sort((x, y) => {
    const d = blendOf(y, w) - blendOf(x, w);
    return Math.abs(d) > 1e-9 ? d : x.order - y.order;
  });

export const formulaOf = (a, w) =>
  `(${a.upside.toFixed(1)}×${w.upside} + ${a.safety.toFixed(1)}×${w.safety} + ${a.ai.toFixed(1)}×${w.ai}) / ${total(w)} = ${blendOf(a, w).toFixed(2)}`;
