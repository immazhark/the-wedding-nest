/**
 * Lightbox for the service gallery. Progressive enhancement: the mosaic is already usable as a
 * set of photographs; this only adds the enlarged view. The enlarged picture reuses the tile's
 * own <picture> (same responsive AVIF/WebP candidates), so no extra image is generated or fetched
 * until a tile is opened.
 */
const root = document.querySelector<HTMLElement>("[data-gallery]");
const dialog = document.querySelector<HTMLDialogElement>("[data-lightbox]");

const stage = dialog?.querySelector<HTMLElement>("[data-lightbox-stage]");
const caption = dialog?.querySelector<HTMLElement>("[data-lightbox-caption]");

if (root && dialog && stage && caption && typeof dialog.showModal === "function") {
  const tiles = Array.from(root.querySelectorAll<HTMLAnchorElement>("[data-gallery-open]"));
  let current = 0;
  let opener: HTMLAnchorElement | undefined;

  const show = (index: number) => {
    const next = (index + tiles.length) % tiles.length;
    const source = tiles[next]?.querySelector<HTMLElement>("picture");
    if (!source) return false;
    const clone = source.cloneNode(true) as HTMLElement;
    const sizes = "min(94vw, 1600px)";
    clone.querySelectorAll("source").forEach((s) => s.setAttribute("sizes", sizes));
    const img = clone.querySelector("img");
    if (!img) return false;
    const alt = img.getAttribute("data-full-alt") ?? "";
    img.setAttribute("sizes", sizes);
    img.setAttribute("alt", alt);
    img.removeAttribute("loading");
    img.className = "lightbox-img";
    stage.replaceChildren(clone);
    current = next;
    caption.textContent = `${current + 1} of ${tiles.length}. ${alt}`;
    return true;
  };

  tiles.forEach((tile, index) =>
    tile.addEventListener("click", (event) => {
      // Modified clicks retain the link's native new-tab/window/download behavior.
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        tile.hasAttribute("download") ||
        (tile.target && tile.target !== "_self")
      )
        return;
      // Cancel the native link only after the enhanced view actually opens.
      if (!show(index)) return;
      try {
        dialog.showModal();
      } catch {
        return;
      }
      opener = tile;
      event.preventDefault();
    }),
  );
  dialog.addEventListener("close", () => {
    // A queued close event must not steal focus from a reopened dialog.
    if (dialog.open) return;
    const tile = opener;
    opener = undefined;
    // Native restoration may return to a different element after non-focus activation.
    if (tile?.isConnected && document.activeElement !== tile) tile.focus();
  });
  dialog.querySelector("[data-lightbox-close]")?.addEventListener("click", () => dialog.close());
  dialog.querySelector("[data-lightbox-prev]")?.addEventListener("click", () => show(current - 1));
  dialog.querySelector("[data-lightbox-next]")?.addEventListener("click", () => show(current + 1));
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") show(current - 1);
    if (event.key === "ArrowRight") show(current + 1);
  });
  // Swipe left or right on touch screens to move between photographs.
  let swipeX: number | undefined;
  dialog.addEventListener(
    "touchstart",
    (event) => {
      swipeX = event.touches.length === 1 ? event.touches[0]?.clientX : undefined;
    },
    { passive: true },
  );
  dialog.addEventListener(
    "touchend",
    (event) => {
      const end = event.changedTouches[0]?.clientX;
      if (swipeX !== undefined && end !== undefined && Math.abs(end - swipeX) > 56) {
        show(current + (end < swipeX ? 1 : -1));
      }
      swipeX = undefined;
    },
    { passive: true },
  );
  // A click on the dark backdrop (the dialog element itself) closes it.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

export {};
