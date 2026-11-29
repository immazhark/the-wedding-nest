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
