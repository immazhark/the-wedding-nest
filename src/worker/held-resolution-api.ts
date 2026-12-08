/** Default-off administrative resolution boundary; never dispatches or releases retention. */
import { InvalidHeldResolution, readHeldResolution, recordHeldResolution } from "./held-resolution";
import { BodyReadTimeout, readBody } from "./request-body";
import type { D1Like } from "./types";

export interface HeldResolutionEnv {
  OPERATOR_HELD_RESOLUTION_ENABLED?: string | undefined;
  OPERATOR_HELD_RESOLVERS?: string | undefined;
  DB?: unknown;
}

interface ResolutionContext {
  /** Verified by the enclosing operator route, not a request body or header. */
  operator: string;
  now: () => string;
  log: (entry: Record<string, string | number | boolean>) => void;
}

const PATH =
  /^\/api\/operator\/delivery-held\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/resolution$/;
const MAX_BODY = 1024;
const BASE = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "x-robots-tag": "noindex, nofollow, noarchive",
};
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { ...BASE, ...headers } });

export function canResolveHeld(env: HeldResolutionEnv, actor: string): boolean {
  return (
    env.OPERATOR_HELD_RESOLUTION_ENABLED === "true" &&
    typeof env.OPERATOR_HELD_RESOLVERS === "string" &&
    env.OPERATOR_HELD_RESOLVERS.split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
      .includes(actor)
  );
}

/** Only called after the existing operator JWT/allowlist verification. */
export async function routeHeldResolution(
  request: Request,
  env: HeldResolutionEnv,
  ctx: ResolutionContext,
): Promise<Response | null> {
  const url = new URL(request.url);
  const match = PATH.exec(url.pathname);
  if (!match) return null;
  if (!canResolveHeld(env, ctx.operator)) return json(404, { error: "not_found" });
  if (request.method !== "GET" && request.method !== "POST") {
    return json(405, { error: "method_not_allowed" }, { allow: "GET, POST" });
  }
  if (!env.DB) return json(503, { error: "not_configured" });
  const db = env.DB as D1Like;
  const eventId = match[1]!;
  if (request.method === "GET") {
    try {
      const resolution = await readHeldResolution(db, eventId);
      return json(200, { resolution });
    } catch {
      ctx.log({ event: "operator", action: "held_resolution_read", outcome: "unavailable" });
      return json(503, { error: "storage_unavailable" });
    }
  }

  // Access cookies are ambient; no cross-origin or form-encoded writes.
  if (request.headers.get("origin") !== url.origin) return json(403, { error: "forbidden_origin" });
  const mediaType = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (mediaType !== "application/json") return json(415, { error: "unsupported_media_type" });
  if (Number(request.headers.get("content-length") ?? "0") > MAX_BODY) {
    return json(413, { error: "too_large" });
  }
  let raw: string | null;
  try {
    raw = await readBody(request, MAX_BODY);
  } catch (error) {
    if (error instanceof BodyReadTimeout) return json(408, { error: "request_timeout" });
    return json(400, { error: "invalid_body" });
  }
  if (raw === null) return json(413, { error: "too_large" });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: "invalid_body" });
  }
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).length !== 4 ||
    !["createdAt", "attempts", "reason", "disposition"].every((key) => Object.hasOwn(body, key))
  ) {
    return json(400, { error: "invalid_review" });
  }

  try {
    const result = await recordHeldResolution(db, { ...body, eventId }, ctx.operator, ctx.now());
    ctx.log({ event: "operator", action: "held_resolution", outcome: result.status });
    if (result.status === "recorded") return json(200, { ok: true });
    if (result.status === "conflict") return json(409, { error: "stale_or_resolved" });
    return json(503, { error: "resolution_unconfirmed" });
  } catch (error) {
    if (error instanceof InvalidHeldResolution) return json(400, { error: "invalid_review" });
    ctx.log({ event: "operator", action: "held_resolution", outcome: "unconfirmed" });
    // Never retry a possibly committed write; caller may perform a separate GET.
    return json(503, { error: "resolution_unconfirmed" });
  }
}
