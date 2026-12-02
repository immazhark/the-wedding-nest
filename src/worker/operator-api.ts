/**
 * Authenticated operator API. The caller (index.ts) must verify the operator first via
 * operator-auth.ts; this module never authenticates. Reads customer data, so every response is
 * no-store. Application logs omit operator/enquiry identifiers; the restricted audit table retains
 * linkable identifiers (see docs/privacy-retention.md). Status writes reuse compare-and-set primitives.
 */
import { InvalidEnquiryTransition, prepareAdvanceEnquiryStatus } from "./operator-status";
import { prepareMarkEnquiryUnsuccessful } from "./privacy";
import type { D1Like, D1PreparedLike } from "./types";
import { BodyReadTimeout, readBody } from "./request-body";
import { withStorageDeadline } from "./storage-deadline";

export interface OperatorStatement extends D1PreparedLike {
  bind(...values: unknown[]): OperatorStatement;
  all<T = unknown>(): Promise<{ results: T[] }>;
}
export interface OperatorD1 extends D1Like {
  prepare(sql: string): OperatorStatement;
}

export interface OperatorApiContext {
  db: OperatorD1;
  operator: string;
  now: () => string;
  log: (entry: Record<string, string | number | boolean>) => void;
}

const STATUSES = ["new", "contacted", "in_progress", "booked", "unsuccessful"] as const;
const ID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const DETAIL = new RegExp(`^/api/operator/enquiries/(${ID})$`, "i");
const STATUS_PATH = new RegExp(`^/api/operator/enquiries/(${ID})/status$`, "i");
const CURSOR_ID = new RegExp(`^${ID}$`);
const MAX_BODY = 1024;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  Response.json(body, {
    status,
    headers: { "cache-control": "no-store", "x-content-type-options": "nosniff", ...extra },
  });

const parsePayload = (raw: string): Record<string, unknown> => {
  try {
    const v: unknown = JSON.parse(raw);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

export async function handleOperatorApi(
  request: Request,
  ctx: OperatorApiContext,
): Promise<Response> {
  const url = new URL(request.url);
  const { db } = ctx;

  if (url.pathname === "/api/operator/enquiries") {
    if (request.method !== "GET")
      return json(405, { error: "method_not_allowed" }, { allow: "GET" });
    const status = url.searchParams.get("status");
    if (status !== null && !(STATUSES as readonly string[]).includes(status)) {
      return json(400, { error: "invalid_status" });
    }
    const asked = Number(url.searchParams.get("limit") ?? DEFAULT_LIMIT);
    const limit = Number.isInteger(asked) && asked > 0 ? Math.min(asked, MAX_LIMIT) : DEFAULT_LIMIT;
    const before = url.searchParams.get("before");
    const beforeId = url.searchParams.get("beforeId");
    if (
      (before === null) !== (beforeId === null) ||
      (before !== null &&
        (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(before) ||
          !Number.isFinite(Date.parse(before)) ||
          new Date(before).toISOString() !== before)) ||
      (beforeId !== null && !CURSOR_ID.test(beforeId))
    ) {
      return json(400, { error: "invalid_cursor" });
    }
    // Only fixed SQL fragments are composed; all request values remain bound.
    // Omitting inactive predicates permits composite-index seeks instead of OR scans.
    const conditions: string[] = [];
    const parameters: (string | number)[] = [];
    if (status !== null) {
      conditions.push("status = ?");
      parameters.push(status);
    }
    if (before !== null && beforeId !== null) {
      conditions.push("(created_at, id) < (?, ?)");
      parameters.push(before, beforeId);
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")} ` : "";
    // IDs break timestamp ties; one extra row determines whether more exist.
    const { results } = await withStorageDeadline(
      db
        .prepare(
          "SELECT id, created_at, status, payload_json FROM enquiries " +
            where +
            "ORDER BY created_at DESC, id DESC LIMIT ?",
        )
        .bind(...parameters, limit + 1)
        .all<{ id: string; created_at: string; status: string; payload_json: string }>(),
    );
    const page = results.slice(0, limit);
    const last = page.at(-1);
    return json(200, {
      nextCursor:
        results.length > limit && last ? { createdAt: last.created_at, id: last.id } : null,
      enquiries: page.map((r) => {
        const p = parsePayload(r.payload_json);
        return {
          id: r.id,
          createdAt: r.created_at,
          status: r.status,
          name: typeof p.name === "string" ? p.name : "",
          occasions: Array.isArray(p.occasions) ? p.occasions : [],
        };
      }),
    });
  }

  const detail = DETAIL.exec(url.pathname);
  if (detail) {
    if (request.method !== "GET")
      return json(405, { error: "method_not_allowed" }, { allow: "GET" });
    const row = await withStorageDeadline(
      db
        .prepare(
          "SELECT id, created_at, status, unsuccessful_at, marketing_consent, consent_at, payload_json FROM enquiries WHERE id = ?1",
        )
        .bind(detail[1]!.toLowerCase())
        .first<{
          id: string;
          created_at: string;
          status: string;
          unsuccessful_at: string | null;
          marketing_consent: number;
          consent_at: string;
          payload_json: string;
        }>(),
    );
    if (!row) return json(404, { error: "not_found" });
    // Keep enquiry details readable, but never represent a failed audit query as empty history.
    let history: { at: string; operator: string; from: string; to: string }[] | null = null;
    try {
      const { results } = await withStorageDeadline(
        db
          .prepare(
            "SELECT at, operator, from_status, to_status FROM operator_audit WHERE enquiry_id = ?1 ORDER BY id DESC LIMIT 20",
          )
          .bind(row.id)
          .all<{ at: string; operator: string; from_status: string; to_status: string }>(),
      );
      history = results.map((h) => ({
        at: h.at,
        operator: h.operator,
        from: h.from_status,
        to: h.to_status,
      }));
    } catch {
      ctx.log({ event: "operator", action: "history", outcome: "unavailable" });
    }
    return json(200, {
      history,
      enquiry: {
        id: row.id,
        createdAt: row.created_at,
        status: row.status,
        unsuccessfulAt: row.unsuccessful_at,
        marketingConsent: row.marketing_consent === 1,
        consentAt: row.consent_at,
        payload: parsePayload(row.payload_json),
      },
    });
  }

  const change = STATUS_PATH.exec(url.pathname);
  if (change) {
    if (request.method !== "POST")
      return json(405, { error: "method_not_allowed" }, { allow: "POST" });
    // CSRF: Access cookies are ambient, so require same-origin JSON.
    if (request.headers.get("origin") !== url.origin)
      return json(403, { error: "forbidden_origin" });
    const mediaType = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
    if (mediaType !== "application/json") return json(415, { error: "unsupported_media_type" });
    if (Number(request.headers.get("content-length") ?? "0") > MAX_BODY)
      return json(413, { error: "too_large" });
    let text: string | null;
    try {
      text = await readBody(request, MAX_BODY);
    } catch (error) {
      if (error instanceof BodyReadTimeout) return json(408, { error: "request_timeout" });
      return json(400, { error: "invalid_body" });
    }
    if (text === null) return json(413, { error: "too_large" });
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return json(400, { error: "invalid_body" });
    }
    const { from, to } = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
    const id = change[1]!.toLowerCase();
    const at = ctx.now();
    let update: D1PreparedLike;
    try {
      update =
        to === "unsuccessful"
          ? prepareMarkEnquiryUnsuccessful(db, id, from, at)
          : prepareAdvanceEnquiryStatus(db, id, from, to);
    } catch (error) {
      if (error instanceof InvalidEnquiryTransition) {
        return json(400, { error: "invalid_transition" });
      }
      ctx.log({ event: "operator", action: "status", outcome: "transaction_failed" });
      return json(503, { error: "status_update_unavailable" });
    }
    let applied: boolean;
    try {
      // D1 batch executes sequentially in one transaction. SQLite changes()
      // refers to the preceding UPDATE; stale actions insert no audit row.
      const audit = db
        .prepare(
          "INSERT INTO operator_audit (at, operator, enquiry_id, from_status, to_status) " +
            "SELECT ?1, ?2, ?3, ?4, ?5 WHERE changes() = 1",
        )
        .bind(at, ctx.operator, id, String(from), String(to));
      const results = await withStorageDeadline(db.batch([update, audit]));
      const [updated, recorded] = results;
      const changes = updated?.meta?.changes;
      if (
        results.length !== 2 ||
        (changes !== 0 && changes !== 1) ||
        recorded?.meta?.changes !== changes
      ) {
        throw new Error("Unexpected operator batch result");
      }
      applied = changes === 1;
    } catch {
      ctx.log({ event: "operator", action: "status", outcome: "transaction_failed" });
      return json(503, { error: "status_update_unavailable" });
    }
    ctx.log({
      event: "operator",
      action: "status",
      to: String(to),
      outcome: applied ? "ok" : "conflict",
    });
    return applied ? json(200, { ok: true }) : json(409, { error: "stale_or_missing" });
  }

  return json(404, { error: "not_found" });
}
