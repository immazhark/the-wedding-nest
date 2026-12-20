import { test } from "node:test";
import assert from "node:assert/strict";
import { pageFailures, visibleText } from "./release-smoke.mjs";

const head =
  '<link rel="canonical" href="https://theweddingnest.in/plan-your-event/">' +
  "<meta http-equiv=\"content-security-policy\" content=\"script-src 'self' 'sha256-abc='\">" +
  '<meta name="robots" content="noindex, nofollow">';
const released = `${head}<main><h2>Your celebration starts with a conversation.</h2>
  <a>Continue on WhatsApp</a><p>No booking is confirmed until we have discussed your requirements.</p></main>
  <script>const preview = "code identifiers are not visible text";</script>`;

test("a released planner page passes", () => {
  assert.deepEqual(pageFailures("/plan-your-event/", released), []);
});

test("visible preview wording fails, but script identifiers do not", () => {
  assert.ok(!visibleText(released).includes("preview"));
  const failures = pageFailures(
    "/plan-your-event/",
    released.replace("<main>", "<main><p>Preview only</p>"),
  );
  assert.match(failures.join(), /preview wording/);
});

test("a rendered personal field fails", () => {
  const failures = pageFailures("/plan-your-event/", released + '<input name="phone">');
  assert.match(failures.join(), /personal contact field/);
});

test("missing noindex fails unless indexing is the approved phase", () => {
  const indexable = released.replace("noindex, nofollow", "index, follow");
  assert.match(pageFailures("/plan-your-event/", indexable).join(), /noindex/);
  assert.deepEqual(pageFailures("/plan-your-event/", indexable, { indexing: true }), []);
});

test("visible Sangeet and missing home contact links fail", () => {
  const home = `${head.replace("plan-your-event/", "")}<p>Sangeet night</p>`;
  const failures = pageFailures("/", home).join("\n");
  assert.match(failures, /Sangeet/);
  assert.match(failures, /tel:\+919966973113/);
});
