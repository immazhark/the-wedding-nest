import { test } from "node:test";
import assert from "node:assert/strict";
import {
  headerFailures,
  indexableRobotsFailures,
  pageFailures,
  robotsFailures,
  sitemapFailures,
  visibleText,
} from "./release-smoke.mjs";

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
  assert.match(
    pageFailures("/plan-your-event/", released, { indexing: true }).join(),
    /robots meta is not/,
  );
});

test("visible Sangeet and missing home contact links fail", () => {
  const home = `${head.replace("plan-your-event/", "")}<p>Sangeet night</p>`;
  const failures = pageFailures("/", home).join("\n");
  assert.match(failures, /Sangeet/);
  assert.match(failures, /tel:\+919966973113/);
});

// The site's own crawl-blocking robots.txt (training crawlers named, then everyone).
const blocked = `User-agent: GPTBot
Disallow: /

User-agent: CCBot
Disallow: /

# Indexing disabled until the owner approves it.
User-agent: *
Disallow: /
`;
// Trimmed from the block Cloudflare prepended on theweddingnest.in (25 Dec 2026).
const cloudflareManaged = `# BEGIN Cloudflare Managed content

User-agent: *
Content-Signal: search=yes,ai-train=no,use=reference
Allow: /

User-agent: GPTBot
Disallow: /

# END Cloudflare Managed Content

${blocked}`;

test("robots.txt: a crawl-blocking file passes", () => {
  assert.deepEqual(robotsFailures(blocked), []);
});

test("robots.txt: a wildcard Allow alongside Disallow: / fails", () => {
  const conflicting = blocked.replace(
    "User-agent: *\nDisallow: /",
    "User-agent: *\nAllow: /\nDisallow: /",
  );
  assert.match(robotsFailures(conflicting).join(), /"Allow: \/" overrides Disallow/);
});

test("robots.txt: an agent group without Disallow: / fails", () => {
  const exempt = `User-agent: Googlebot\nDisallow: /private/\n\n${blocked}`;
  assert.match(robotsFailures(exempt).join(), /group "Googlebot": no Disallow/);
});

test("robots.txt: Cloudflare managed injection fails although Disallow: / is present", () => {
  assert.match(cloudflareManaged, /^Disallow: \/$/m);
  const failures = robotsFailures(cloudflareManaged).join("\n");
  assert.match(failures, /Allow: \/" overrides/);
  assert.match(failures, /Content-Signal grants search/);
  assert.match(failures, /Cloudflare managed robots\.txt is injected/);
});

test("robots.txt: a file with no wildcard group fails", () => {
  assert.match(
    robotsFailures("User-agent: GPTBot\nDisallow: /\n").join(),
    /no User-agent: \* group/,
  );
});

const goodHeaders = new Headers({
  "x-robots-tag": "noindex, nofollow",
  "content-security-policy": "frame-ancestors 'none'; base-uri 'self'",
});

test("response headers: noindex and frame-ancestors pass", () => {
  assert.deepEqual(headerFailures("/", goodHeaders), []);
});

test("response headers: a missing noindex header fails unless indexing is approved", () => {
  const h = new Headers(goodHeaders);
  h.delete("x-robots-tag");
  assert.match(headerFailures("/", h).join(), /x-robots-tag lacks noindex/);
  assert.deepEqual(headerFailures("/", h, { indexing: true }), []);
  assert.match(headerFailures("/", goodHeaders, { indexing: true }).join(), /still sends noindex/);
});

test("response headers: a missing frame-ancestors CSP fails", () => {
  const h = new Headers(goodHeaders);
  h.delete("content-security-policy");
  assert.match(headerFailures("/", h).join(), /frame-ancestors/);
});

test("HTML: a page without a noindex robots meta fails", () => {
  const noMeta = released.replace('<meta name="robots" content="noindex, nofollow">', "");
  assert.match(pageFailures("/plan-your-event/", noMeta).join(), /robots meta lacks noindex/);
});

const open = `User-agent: *
Allow: /
Disallow: /operator/
Sitemap: https://theweddingnest.in/sitemap.xml
`;

test("indexing: an open robots.txt passes; a blocked or altered one fails", () => {
  assert.deepEqual(indexableRobotsFailures(open), []);
  assert.match(indexableRobotsFailures(blocked).join(), /blocks the whole site/);
  assert.match(indexableRobotsFailures(blocked).join(), /sitemap/);
  assert.match(
    indexableRobotsFailures(`# BEGIN Cloudflare Managed content\n${open}`).join(),
    /managed/,
  );
});

test("indexing: only the AI training crawlers may be blocked", () => {
  const training = ["GPTBot", "ClaudeBot", "Google-Extended", "CCBot"]
    .map((bot) => `User-agent: ${bot}\nDisallow: /\n\n`)
    .join("");
  assert.deepEqual(indexableRobotsFailures(training + open), []);
  const search = `User-agent: Googlebot\nDisallow: /\n\n${open}`;
  assert.match(indexableRobotsFailures(search).join(), /blocks the whole site for Googlebot/);
});

test("indexing: the sitemap lists the public pages on the apex only", () => {
  const xml = (...urls) => urls.map((u) => `<url><loc>${u}</loc></url>`).join("");
  const home = "https://theweddingnest.in/";
  assert.deepEqual(sitemapFailures(xml(home, `${home}plan-your-event/`)), []);
  assert.match(sitemapFailures("").join(), /home page/);
  assert.match(sitemapFailures(xml(home, "https://x.workers.dev/")).join(), /unexpected/);
  assert.match(sitemapFailures(xml(home, `${home}operator/`)).join(), /unexpected/);
});
