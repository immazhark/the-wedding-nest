#!/usr/bin/env node
/**
 * Phase A (website-only) release smoke test. Read-only: GET requests plus one POST that must
 * be refused. Usage: node scripts/release-smoke.mjs https://theweddingnest.in
 * Exit code 0 only when every check passes. No dependencies; Node 20+.
 */

const PREVIEW_WORDING =
  /\bpreview\b|pre-launch|can[’']t (be )?sen[dt]|isn[’']t switched on|sample details|fictional/i;
const CONTACT_LINKS = [
  'href="tel:+919966973113"',
  'href="tel:+918686773095"',
  'href="mailto:theweddingnest.events@gmail.com"',
  'href="https://wa.me/919966973113"',
];
const PERSONAL_FIELDS = /name="(name|phone|consent|marketingConsent|contactChannel)"/;

/** Visible text only: scripts, styles and tags removed. */
export function visibleText(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
}

/** Checks for one released page. Returns failure messages (empty when the page passes). */
export function pageFailures(path, html, { indexing = false } = {}) {
  const fail = [];
  const text = visibleText(html);
  const wording = text.match(PREVIEW_WORDING);
  if (wording) fail.push(`${path}: preview wording "${wording[0]}"`);
  if (/sangeet/i.test(text)) fail.push(`${path}: retired occasion "Sangeet" is visible`);
  if (!/<link rel="canonical" href="https:\/\/theweddingnest\.in\//.test(html))
    fail.push(`${path}: canonical is not on https://theweddingnest.in/`);
  if (!/http-equiv="content-security-policy" content="[^"]*sha256-/.test(html))
    fail.push(`${path}: hash-based CSP meta missing`);
  const robots = html.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? "";
  if (!indexing && !/noindex/.test(robots)) fail.push(`${path}: robots meta lacks noindex`);
  if (path === "/plan-your-event/") {
    if (PERSONAL_FIELDS.test(html)) fail.push(`${path}: personal contact field rendered`);
    for (const copy of ["Continue on WhatsApp", "No booking is confirmed"])
      if (!text.includes(copy)) fail.push(`${path}: missing "${copy}"`);
  }
  if (path === "/")
    for (const link of CONTACT_LINKS) if (!html.includes(link)) fail.push(`/: missing ${link}`);
  return fail;
}

/**
 * robots.txt while crawling is blocked. A "Disallow: /" line alone proves nothing: crawlers obey
 * only the group naming them (all `*` groups merged), and an equal-length Allow beats a Disallow
 * (RFC 9309 2.2.2). So every group must disallow / and none may allow anything.
 */
export function robotsFailures(txt) {
  const fail = [];
  const groups = [];
  let group = null;
  let agentLine = false;
  for (const raw of txt.split(/\r?\n/)) {
    const m = raw.replace(/#.*/, "").match(/^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/);
    if (!m) continue;
    const [key, value] = [m[1].toLowerCase(), m[2]];
    if (key === "user-agent") {
      if (!agentLine) groups.push((group = { agents: [], rules: [] }));
      group.agents.push(value);
      agentLine = true;
    } else {
      agentLine = false;
      group?.rules.push([key, value]);
    }
  }
  if (!groups.some((g) => g.agents.includes("*"))) fail.push("robots.txt: no User-agent: * group");
  for (const { agents, rules } of groups) {
    const who = `robots.txt group "${agents.join(", ")}"`;
    if (!rules.some(([k, v]) => k === "disallow" && v === "/")) fail.push(`${who}: no Disallow: /`);
    for (const [k, v] of rules) {
      if (k === "allow" && v) fail.push(`${who}: "Allow: ${v}" overrides Disallow: /`);
      if (k === "content-signal" && /search\s*=\s*yes/i.test(v))
        fail.push(`${who}: Content-Signal grants search`);
    }
  }
  if (fail.length && /BEGIN Cloudflare Managed/i.test(txt))
    fail.push("robots.txt: Cloudflare managed robots.txt is injected; turn it off for this zone");
  return fail;
}

/** Response-header checks for one released page. */
export function headerFailures(path, headers, { indexing = false } = {}) {
  const fail = [];
  if (!indexing && !/noindex/.test(headers.get("x-robots-tag") ?? ""))
    fail.push(`${path}: x-robots-tag lacks noindex`);
  if (!/frame-ancestors 'none'/.test(headers.get("content-security-policy") ?? ""))
    fail.push(`${path}: CSP header lacks frame-ancestors 'none'`);
  return fail;
}

async function main(base, indexing) {
  const fail = [];
  const get = async (path) => {
    const res = await fetch(new URL(path, base), { redirect: "manual" });
    return { res, body: await res.text() };
  };
  for (const path of [
    "/",
    "/plan-your-event/",
    "/privacy/",
    "/services/hyderabadi-wedding-catering/",
  ]) {
    const { res, body } = await get(path);
    if (res.status !== 200) fail.push(`${path}: HTTP ${res.status}`);
    else fail.push(...pageFailures(path, body, { indexing }));
    fail.push(...headerFailures(path, res.headers, { indexing }));
  }
  const robots = await get("/robots.txt");
  if (robots.res.status !== 200) fail.push(`robots.txt: HTTP ${robots.res.status}`);
  else if (!indexing) fail.push(...robotsFailures(robots.body));
  const missing = await get("/no-such-page-release-smoke/");
  if (missing.res.status !== 404)
    fail.push(`unknown path: HTTP ${missing.res.status}, expected 404`);
  const api = await fetch(new URL("/api/enquiry", base), { method: "POST", body: "{}" });
  if (api.status < 400) fail.push(`POST /api/enquiry: HTTP ${api.status}; intake must be refused`);
  else console.log(`ok  POST /api/enquiry refused (HTTP ${api.status})`);
  for (const f of fail) console.log(`FAIL ${f}`);
  console.log(
    fail.length ? `${fail.length} check(s) failed for ${base}` : `PASS: all checks for ${base}`,
  );
  return fail.length ? 1 : 0;
}

// Runs only when executed directly, not when imported by its test.
if (process.argv[1]?.endsWith("release-smoke.mjs")) {
  const base = process.argv[2];
  if (!base) {
    console.error("Usage: node scripts/release-smoke.mjs <base-url> [--indexing]");
    process.exit(2);
  }
  process.exit(await main(base, process.argv.includes("--indexing")));
}
