/** Decorative service films: preserve the poster unless current interaction permits playback. */
const MIN_VISIBLE_RATIO = 0.01;
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
type ConnectionHints = EventTarget & { saveData?: boolean; effectiveType?: string };
const connection = (navigator as Navigator & { connection?: ConnectionHints }).connection;

document.querySelectorAll<HTMLElement>(".door:has([data-door-film])").forEach((door) => {
  const film = door.querySelector<HTMLVideoElement>("[data-door-film]");
  if (!film) return;
  let hovered = false;
  let focused = false;
  let pending = false;
  let playing = false;
  let generation = 0;
  let visible = false;
  const allowed = () =>
    visible &&
    (hovered || focused) &&
    canHover.matches &&
    !calm.matches &&
    !connection?.saveData &&
    connection?.effectiveType !== "slow-2g" &&
    connection?.effectiveType !== "2g" &&
    navigator.onLine &&
    document.visibilityState === "visible";
  const stop = () => {
    generation++;
    pending = false;
    playing = false;
    film.pause();
    door.removeAttribute("data-film-on");
  };
  const sync = () => {
    if (!allowed()) {
      stop();
      return;
    }
    if (pending || playing) return;
    const src = film.dataset["src"];
    if (!src) return;
    if (!film.getAttribute("src")) film.src = src;
    const request = ++generation;
    pending = true;
    void film.play().then(
      () => {
        if (request !== generation) {
          if (!allowed() || (!pending && !playing)) film.pause();
          return;
        }
        pending = false;
        if (!allowed()) {
          stop();
          return;
        }
        playing = true;
        door.setAttribute("data-film-on", "");
      },
      () => {
        if (request !== generation) return;
        pending = false;
        playing = false;
        door.removeAttribute("data-film-on");
      },
    );
  };
  // A focused card can remain focused while scrolled offscreen. Keep the still
  // photograph and stop decorative playback until at least 1% is visible.
  if (typeof IntersectionObserver === "undefined") return;
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting && entry.intersectionRatio >= MIN_VISIBLE_RATIO);
      sync();
    },
    { threshold: MIN_VISIBLE_RATIO },
  );
  observer.observe(door);
  door.addEventListener("pointerenter", () => {
    hovered = true;
    sync();
  });
  door.addEventListener("pointerleave", () => {
    hovered = false;
    sync();
  });
  door.addEventListener("focusin", () => {
    focused = true;
    sync();
  });
  door.addEventListener("focusout", (event) => {
    focused = event.relatedTarget instanceof Node && door.contains(event.relatedTarget);
    sync();
  });
  // Native playback interruptions must restore the still photograph.
  film.addEventListener("pause", () => {
    if (film.paused && !pending) {
      playing = false;
      door.removeAttribute("data-film-on");
    }
  });
  film.addEventListener("error", stop);
  calm.addEventListener("change", sync);
  canHover.addEventListener("change", sync);
  connection?.addEventListener?.("change", sync);
  window.addEventListener("online", sync);
  window.addEventListener("offline", sync);
  document.addEventListener("visibilitychange", sync);
});

export {};
