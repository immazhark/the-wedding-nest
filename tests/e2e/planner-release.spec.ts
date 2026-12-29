/**
 * Runs only against the released-website build (npm run build:release; projects release-*):
 * public display on, live intake off. The planner must be a four-step, contact-only tool
 * that never asks for personal details, never submits, and carries no preview wording.
 */
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { publishedServiceSlugs } from "../support/publication-records";

const PREVIEW_WORDING =
  /preview|pre-launch|can[’']t be sent|can[’']t send|isn[’']t switched on|sample details|fictional/i;

const next = (page: Page) => page.getByRole("button", { name: /^(Continue|Review)/ }).click();

async function open(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/plan-your-event/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

async function toReview(page: Page) {
  await page.getByRole("checkbox", { name: "Valima" }).check();
  await next(page);
  await page.getByRole("radio", { name: /End-to-end planning/ }).check();
  await next(page);
  await page.getByRole("checkbox", { name: /Hyderabadi heritage/ }).check();
  await next(page);
  await page.getByLabel(/Approximate guests/).fill("250");
  await page.getByLabel(/Venue or area/).fill("Sample Venue Road");
  await next(page);
}

const reviewHeading = (page: Page) =>
  page.getByRole("heading", { name: "Your celebration starts with a conversation." });

test("four planning steps with accurate progress, then the conversation hand-off", async ({
  page,
}) => {
  await open(page);
  const count = page.locator("[data-step-count]");
  const track = page.locator("[data-progress-track]");
  await expect(count).toHaveText("Step 1 of 4");
  await expect(track).toHaveAttribute("aria-valuemax", "4");
  await expect(page.locator("[data-progress-item]")).toHaveText([
    /Occasion/,
    /Scope/,
    /Style/,
    /Details/,
  ]);

  await page.getByRole("checkbox", { name: "Valima" }).check();
  await next(page);
  await expect(count).toHaveText("Step 2 of 4");
  await page.getByRole("radio", { name: /End-to-end planning/ }).check();
  await next(page);
  await expect(count).toHaveText("Step 3 of 4");
  await next(page);
  await expect(count).toHaveText("Step 4 of 4");
  await expect(track).toHaveAttribute("aria-valuetext", "Step 4 of 4");
  // The last planning step leads to review, not to a contact step.
  await expect(page.getByRole("button", { name: /^Review/ })).toBeVisible();
  await next(page);

  await expect(reviewHeading(page)).toBeVisible();
  await expect(reviewHeading(page)).toBeFocused();
  await expect(
    page.getByText("Share your planning preferences with our team. Together, we’ll discuss"),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /Continue on WhatsApp/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Send by email" })).toBeVisible();
  await expect(
    page.getByText("No booking is confirmed until we have discussed your requirements."),
  ).toBeVisible();
});

test("never renders or requests personal contact fields", async ({ page }) => {
  await open(page);
  for (const name of ["name", "phone", "consent", "marketingConsent", "contactChannel"]) {
    await expect(page.locator(`[name="${name}"]`)).toHaveCount(0);
  }
  await expect(page.locator('[data-stage="contact"]')).toHaveCount(0);
  await expect(page.locator("[data-preview-skip-contact]")).toHaveCount(0);
  await toReview(page);
  await expect(page.locator(".summary")).not.toContainText(/Name|Phone|Preferred way/);
});

test("hand-off links carry planning choices only and nothing is submitted", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET" || r.url().includes("/api/")) requests.push(r.url());
  });
  await open(page);
  await toReview(page);

  const whatsapp = await page
    .getByRole("link", { name: /Continue on WhatsApp/ })
    .getAttribute("href");
  const email = await page.getByRole("link", { name: "Send by email" }).getAttribute("href");
  for (const href of [whatsapp, email]) {
    const text = decodeURIComponent(href ?? "");
    expect(text).toContain("The Wedding Nest — Planning choices");
    expect(text).toContain("Valima");
    expect(text).toContain("250");
    expect(text).not.toContain("Sample Venue Road");
  }
  expect(whatsapp).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
  expect(email).toMatch(/^mailto:/);
  expect(requests).toEqual([]);
  await expect(page.locator("[data-send]")).toHaveCount(0);
});

test("back from review returns to Details; refresh keeps non-personal choices", async ({
  page,
}) => {
  await open(page);
  await toReview(page);
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.locator("[data-step-count]")).toHaveText("Step 4 of 4");
  await expect(page.getByLabel(/Approximate guests/)).toHaveValue("250");

  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Valima" })).toBeChecked();
  await next(page);
  await expect(page.getByRole("radio", { name: /End-to-end planning/ })).toBeChecked();
  // Venue is never stored in the browser draft.
  const draft = await page.evaluate(() => JSON.stringify(localStorage));
  expect(draft).not.toContain("Sample Venue Road");
});

test("review is reachable and actionable by keyboard alone", async ({ page }) => {
  await open(page);
  const pressNext = async () => {
    await page.getByRole("button", { name: /^(Continue|Review)/ }).focus();
    await page.keyboard.press("Enter");
  };
  await page.getByRole("checkbox", { name: "Valima" }).focus();
  await page.keyboard.press("Space");
  await pressNext();
  await expect(page.locator("[data-step-count]")).toHaveText("Step 2 of 4");
  await page.getByRole("radio", { name: /End-to-end planning/ }).focus();
  await page.keyboard.press("Space");
  await pressNext();
  await expect(page.locator("[data-step-count]")).toHaveText("Step 3 of 4");
  await pressNext();
  await expect(page.locator("[data-step-count]")).toHaveText("Step 4 of 4");
  await pressNext();
  await expect(reviewHeading(page)).toBeFocused();
  const whatsapp = page.getByRole("link", { name: /Continue on WhatsApp/ });
  for (let i = 0; i < 40 && !(await whatsapp.evaluate((el) => el === document.activeElement)); i++)
    await page.keyboard.press("Tab");
  await expect(whatsapp).toBeFocused();
});

test("review has no accessibility violations", async ({ page }) => {
  await open(page);
  await toReview(page);
  const results = await new AxeBuilder({ page }).include("[data-planner]").analyze();
  expect(results.violations).toEqual([]);
});

for (const path of ["/", "/plan-your-event/", "/privacy/", "/services/wedding-cars-hyderabad/"]) {
  test(`no preview or pre-launch wording on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("body")).not.toContainText(PREVIEW_WORDING);
    await expect(page.locator("[data-preview-notice], #planner-disclosure")).toHaveCount(0);
  });
}

test("privacy notice describes the contact-only website accurately", async ({ page }) => {
  await page.goto("/privacy/");
  await expect(page).toHaveTitle(/^Privacy · The Wedding Nest$/);
  const body = page.locator("main");
  await expect(body).toContainText(
    "does not submit your planning choices or contact information to The Wedding Nest",
  );
  await expect(body).toContainText("WhatsApp, telephone or email");
  await expect(body).toContainText("seven days");
  await expect(body).toContainText("hosted by Cloudflare");
  await expect(body.getByRole("link", { name: /theweddingnest\.events@gmail\.com/ })).toBeVisible();
  // No retention period or legal guarantee is promised for this release.
  await expect(body).not.toContainText(/90 days|guarantee|never processed/i);
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Privacy" })).toBeVisible();
});

test("the site stays noindex in the released build", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("revealing the planner moves nothing: same planner and footer position before and after", async ({
  page,
}) => {
  await page.setViewportSize({ width: 412, height: 823 });
  // Hold scripts back until the browser has painted the no-JS fallback, as slow devices do.
  let release = () => {};
  const painted = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*.js", async (route) => {
    await painted;
    await route.continue();
  });
  await page.addInitScript(() => {
    const w = window as unknown as { __before?: number[] };
    const sample = () => {
      const planner = document.getElementById("planner");
      const footer = document.querySelector("footer");
      const ready = document.querySelector("[data-planner-interactive][data-ready]");
      if (planner && footer && !ready)
        w.__before = [planner.getBoundingClientRect().top, footer.getBoundingClientRect().top];
      if (!ready) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.goto("/plan-your-event/", { waitUntil: "commit" });
  await page.waitForFunction(() => "__before" in window);
  release();
  await expect(page.locator("[data-planner-form]")).toBeVisible();
  const { before, after } = await page.evaluate(() => ({
    before: (window as unknown as { __before?: number[] }).__before,
    after: [
      document.getElementById("planner")!.getBoundingClientRect().top,
      document.querySelector("footer")!.getBoundingClientRect().top,
    ],
  }));
  expect(before, "fallback was painted before the planner initialised").toBeDefined();
  expect(after).toEqual(before);
});

test("planner copy says four steps, never five", async ({ page }) => {
  for (const path of ["/", ...publishedServiceSlugs().map((slug) => `/services/${slug}/`)]) {
    await page.goto(path);
    await expect(page.locator("main"), path).not.toContainText(/\bfive\b/i);
    if (path !== "/")
      await expect(page.locator(".svc-close"), path).toContainText("four-step planner");
    // An empty list box would draw a stray line above the real list.
    await expect(page.locator(".svc-panels:not(:has(*))"), path).toHaveCount(0);
  }
  await page.goto("/plan-your-event/");
  await expect(page.locator("main")).not.toContainText(/\bfive\b/i);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /four-step/);
  await expect(page.getByText(/Four short steps/)).toBeVisible();
});

// The full site suite runs on the design-preview build; these are the site-wide release gates
// re-run on the build that would actually be published.
const RELEASE_ROUTES = [
  "/",
  "/plan-your-event/",
  "/privacy/",
  ...publishedServiceSlugs().map((slug) => `/services/${slug}/`),
];

for (const path of RELEASE_ROUTES) {
  test(`release ${path}: no console errors, CSP violations or serious axe issues`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.emulateMedia({ reducedMotion: "reduce" });
    const res = await page.goto(path, { waitUntil: "networkidle" });
    expect(res?.status()).toBe(200);
    expect(errors).toEqual([]);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const serious = results.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact ?? ""),
    );
    expect(
      serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    ).toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
