import { expect, test } from "@playwright/test";

test("explicit film playback transfers focus and restores it on failure", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (!this.closest("[data-film]")) return play.call(this);
      return new Promise<void>((resolve, reject) => {
        this.addEventListener("twn-test-reject", () => reject(new Error("Test rejection")), {
          once: true,
        });
        this.addEventListener("twn-test-resolve", () => resolve(), { once: true });
      });
    };
  });
  await page.goto("/");
  const films = page.locator("[data-film]");
  const first = films.nth(0);
  const second = films.nth(1);
  const button = first.locator("[data-film-play]");
  const video = first.locator("video");
  const nextButton = second.locator("[data-film-play]");
  const nextVideo = second.locator("video");

  await button.focus();
  await button.press("Enter");
  await expect(button).toBeHidden();
  await expect(video).toHaveJSProperty("controls", true);
  await expect(video).toBeFocused();
  await video.dispatchEvent("twn-test-reject");
  await expect(button).toBeVisible();
  await expect(button).toBeFocused();
  await expect(video).toHaveJSProperty("controls", false);

  await button.press("Enter");
  await expect(video).toBeFocused();
  await nextButton.focus();
  await video.dispatchEvent("twn-test-reject");
  await expect(button).toBeVisible();
  await expect(nextButton).toBeFocused();

  await nextButton.press("Enter");
  await nextVideo.dispatchEvent("twn-test-resolve");
  await expect(nextVideo).toBeFocused();
  await expect(nextVideo).toHaveJSProperty("controls", true);
});

test("explicit films recover from native errors without stealing focus or interrupting retry", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const films = page.locator("[data-film]");
  await expect(films.first().locator("[data-film-play]")).toBeVisible();
  const results = await page.evaluate(async () => {
    const cards = document.querySelectorAll<HTMLElement>("[data-film]");
    const video = cards[0]!.querySelector<HTMLVideoElement>("video")!;
    const button = cards[0]!.querySelector<HTMLButtonElement>("[data-film-play]")!;
    const other = cards[1]!.querySelector<HTMLButtonElement>("[data-film-play]")!;
    const requests: Array<{ resolve: () => void; reject: (error: Error) => void }> = [];
    let failed = false;
    let loads = 0;
    Object.defineProperty(video, "error", {
      get: () => (failed ? { code: 2 } : null),
    });
    video.load = () => {
      loads++;
      failed = false;
    };
    video.play = () =>
      new Promise<void>((resolve, reject) => {
        requests.push({ resolve, reject });
      });
    video.pause = () => {};
    const start = () => {
      button.focus();
      button.click();
    };
    const error = () => {
      failed = true;
      video.dispatchEvent(new Event("error"));
    };
    const recovered = () => !button.hidden && !video.controls;

    start();
    error();
    const pendingErrorRecovered = recovered() && document.activeElement === button;
    if (!pendingErrorRecovered) return { pendingErrorRecovered };
    start();
    requests[0]!.reject(new Error("Superseded play request"));
    await Promise.resolve();
    const staleFailureIgnored = button.hidden && video.controls && document.activeElement === video;
    const resourceRetried = loads === 1 && requests.length === 2;
    requests[1]!.resolve();
    await Promise.resolve();
    video.dispatchEvent(new Event("pause"));
    const nativePauseKeepsControls = button.hidden && video.controls;
    other.focus();
    error();
    const settledErrorRecovered = recovered() && document.activeElement === other;
    return {
      pendingErrorRecovered,
      staleFailureIgnored,
      resourceRetried,
      nativePauseKeepsControls,
      settledErrorRecovered,
    };
  });
  expect(results).toEqual({
    pendingErrorRecovered: true,
    staleFailureIgnored: true,
    resourceRetried: true,
    nativePauseKeepsControls: true,
    settledErrorRecovered: true,
  });
});

// A05: the film posters were raw JPEGs from /media/; they now come from the image pipeline.
test("home film posters are responsive AVIF from the image pipeline", async ({ page }) => {
  await page.goto("/");
  for (const card of [".film-wide", ".film-tall"]) {
    const frame = page.locator(card);
    await expect(frame.locator('picture source[type="image/avif"]')).toHaveCount(1);
    const poster = frame.locator("img.film-poster");
    await expect(poster).toHaveAttribute("loading", "lazy");
    await expect(poster).toHaveAttribute("aria-hidden", "true");
    await expect(poster).not.toHaveAttribute("src", /^\/media\//);
  }
});

// A05: service film posters were raw JPEGs from /media/; they now come from the image pipeline.
for (const slug of ["hyderabadi-wedding-catering", "trousseau-packing-hyderabad"]) {
  test(`${slug} film poster is a responsive AVIF from the image pipeline`, async ({ page }) => {
    await page.goto(`/services/${slug}/`);
    const frame = page.locator("[data-loop]");
    await expect(frame.locator('picture source[type="image/avif"]')).toHaveCount(1);
    const poster = frame.locator("img.loop-poster");
    await expect(poster).toHaveAttribute("loading", "lazy");
    await expect(poster).not.toHaveAttribute("src", /^\/media\//);
  });
}
