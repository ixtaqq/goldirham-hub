// Stories arrive one at a time; the ones that don't make the brief are struck out.
export function initStack({ reduced }) {
  const list = document.querySelector("#run-list");
  return {
    node: list,
    arrive() {
      if (reduced) return;
      [...list.children].forEach((item, i) => {
        const delay = i * 130;
        item.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" });
        if (!item.classList.contains("is-out")) return;
        const later = { duration: 420, delay: 1250 + i * 60, easing: "cubic-bezier(0.6, 0, 0.3, 1)", fill: "backwards" };
        item.querySelector(".head").animate([{ backgroundSize: "0 1.5px" }, { backgroundSize: "100% 1.5px" }], later);
        item.querySelector(".why").animate([{ opacity: 0 }, { opacity: 1 }], later);
        item.animate([{ color: "var(--ink)" }, { color: "var(--quiet)" }], later);
      });
    },
  };
}
