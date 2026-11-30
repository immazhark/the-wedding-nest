import { expect, test, type Locator } from "@playwright/test";

async function revealDoor(door: Locator) {
  await door.scrollIntoViewIfNeeded();
  await door.evaluate(
    (element) =>
      new Promise<void>((resolve) => {
        const observer = new IntersectionObserver(([entry]) => {
          if (entry?.isIntersecting && entry.intersectionRatio > 0) {
            observer.disconnect();
            resolve();
          }
        });
        observer.observe(element);
      }),
  );
}

test("decorative service film ignores stale playback and live reduced motion", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Service-door films are restricted to fine-pointer hover devices");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    const pause = HTMLMediaElement.prototype.pause;
    // This test controls playback promises; do not initiate a real door-media load/error.
    const source = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "src")!;
    Object.defineProperty(HTMLMediaElement.prototype, "src", {
      ...source,
      set(this: HTMLMediaElement, value: string) {
        if (!this.hasAttribute("data-door-film")) source.set!.call(this, value);
      },
    });
    const requests = new WeakMap<HTMLMediaElement, Array<() => void>>();
    HTMLMediaElement.prototype.play = function () {
      if (!this.hasAttribute("data-door-film")) return play.call(this);
      let queue = requests.get(this);
      if (!queue) {
        queue = [];
        requests.set(this, queue);
      }
      this.dataset["testPlays"] = String(queue.length + 1);
      return new Promise<void>((resolve) => queue.push(resolve));
    };
    HTMLMediaElement.prototype.pause = function () {
      if (!this.hasAttribute("data-door-film")) pause.call(this);
    };
    document.addEventListener("door-test-resolve", (event) => {
      const video = event.target;
      if (video instanceof HTMLMediaElement) {
        const index = Number(video.dataset["testResolve"]);
        requests.get(video)?.[index]?.();
      }
    });
  });
  await page.route(/\/media\/.*\.mp4$/, (route) => route.abort());
  await page.goto("/");
  const door = page.locator(".door:has([data-door-film])").first();
  await revealDoor(door);
  const film = door.locator("[data-door-film]");
  const resolve = (index: number) =>
    film.evaluate((video, i) => {
      (video as HTMLElement).dataset["testResolve"] = String(i);
      video.dispatchEvent(new Event("door-test-resolve", { bubbles: true }));
    }, index);
  await door.dispatchEvent("pointerenter");
  await expect(film).toHaveAttribute("data-test-plays", "1");
  await door.dispatchEvent("pointerleave");
  await resolve(0);
  await expect(door).not.toHaveAttribute("data-film-on", "");
  await door.dispatchEvent("pointerenter");
  await expect(film).toHaveAttribute("data-test-plays", "2");
  await resolve(1);
  await expect(door).toHaveAttribute("data-film-on", "");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(door).not.toHaveAttribute("data-film-on", "");
  await door.dispatchEvent("pointerleave");
  await door.dispatchEvent("pointerenter");
  await expect(film).toHaveAttribute("data-test-plays", "2");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(film).toHaveAttribute("data-test-plays", "3");
  await resolve(2);
  await expect(door).toHaveAttribute("data-film-on", "");
});

test("native service-door interruptions restore the photograph and permit retry", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Service-door films are restricted to fine-pointer hover devices");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const door = page.locator(".door:has([data-door-film])").first();
  await revealDoor(door);
  const results = await door.evaluate(async (element) => {
    const video = element.querySelector<HTMLVideoElement>("[data-door-film]")!;
    const requests: Array<() => void> = [];
    let paused = true;
    Object.defineProperty(video, "src", { set: () => {} });
    Object.defineProperty(video, "paused", { get: () => paused });
    video.play = () =>
      new Promise<void>((resolve) => {
        requests.push(() => {
          paused = false;
          resolve();
        });
      });
    video.pause = () => {
      paused = true;
    };
    const intent = (type: string) => element.dispatchEvent(new Event(type));
    const playing = () => element.hasAttribute("data-film-on");
    const resolve = async (index: number) => {
      requests[index]!();
      await Promise.resolve();
    };
    intent("pointerenter");
    await resolve(0);
    const started = playing();
    video.dispatchEvent(new Event("pause"));
    const ignoredStalePause = playing();
    paused = true;
    video.dispatchEvent(new Event("pause"));
    const restoredAfterPause = !playing();
    intent("focusin");
    await resolve(1);
    const retried = playing();
    video.dispatchEvent(new Event("error"));
    const restoredAfterError = !playing() && paused;
    intent("pointerenter");
    video.dispatchEvent(new Event("error"));
    await resolve(2);
    const ignoredInterruptedRequest = !playing() && paused;
    return {
      started,
      ignoredStalePause,
      restoredAfterPause,
      retried,
      restoredAfterError,
      ignoredInterruptedRequest,
    };
  });
  expect(results).toEqual({
    started: true,
    ignoredStalePause: true,
    restoredAfterPause: true,
    retried: true,
    restoredAfterError: true,
    ignoredInterruptedRequest: true,
  });
});

test("decorative service films honor live constrained network hints", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Service-door films are restricted to fine-pointer hover devices");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const connection = Object.assign(new EventTarget(), { effectiveType: "2g", saveData: false });
    Object.defineProperty(navigator, "connection", { configurable: true, value: connection });
    Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
    const source = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "src")!;
    Object.defineProperty(HTMLMediaElement.prototype, "src", {
      ...source,
      set(this: HTMLMediaElement, value: string) {
        if (this.hasAttribute("data-door-film")) this.dataset["testSource"] = "assigned";
        else source.set!.call(this, value);
      },
    });
    const play = HTMLMediaElement.prototype.play;
    const pause = HTMLMediaElement.prototype.pause;
    HTMLMediaElement.prototype.play = function () {
      if (!this.hasAttribute("data-door-film")) return play.call(this);
      this.dataset["testPlays"] = String(Number(this.dataset["testPlays"] ?? 0) + 1);
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function () {
      if (!this.hasAttribute("data-door-film")) pause.call(this);
    };
  });
  await page.goto("/");
  const door = page.locator(".door:has([data-door-film])").first();
  await revealDoor(door);
  const film = door.locator("[data-door-film]");
  const changeNetwork = (effectiveType: string) =>
    page.evaluate((type) => {
      const connection = (
        navigator as Navigator & { connection: EventTarget & { effectiveType: string } }
      ).connection;
      connection.effectiveType = type;
      connection.dispatchEvent(new Event("change"));
    }, effectiveType);
  await door.dispatchEvent("pointerenter");
  await expect(film).not.toHaveAttribute("data-test-source", "assigned");
  await expect(door).not.toHaveAttribute("data-film-on", "");
  await changeNetwork("4g");
  await expect(film).toHaveAttribute("data-test-plays", "1");
  await expect(door).toHaveAttribute("data-film-on", "");
  await changeNetwork("slow-2g");
  await expect(door).not.toHaveAttribute("data-film-on", "");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
    window.dispatchEvent(new Event("offline"));
  });
  await changeNetwork("4g");
  await expect(film).toHaveAttribute("data-test-plays", "1");
  await expect(door).not.toHaveAttribute("data-film-on", "");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
    window.dispatchEvent(new Event("online"));
  });
  await expect(film).toHaveAttribute("data-test-plays", "2");
  await expect(door).toHaveAttribute("data-film-on", "");
});
