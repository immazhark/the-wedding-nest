/** Routes /operator (UI) and /api/operator/* behind operator authentication. */
import { handleOperatorApi, type OperatorD1 } from "./operator-api";
import type { FetcherLike } from "./types";
import { canResolveHeld, routeHeldResolution, type HeldResolutionEnv } from "./held-resolution-api";
import { withStorageDeadline } from "./storage-deadline";
import {
  readDeliveryOverview,
  readHeldDeliveries,
  InvalidHeldDeliveryQuery,
  type DeliveryD1,
} from "./operator-delivery";

export interface OperatorRouteEnv extends HeldResolutionEnv {
  ASSETS: FetcherLike;
}
export interface OperatorRouteDeps {
  /** Resolves the verified operator email or null. */
  authenticate: (request: Request) => Promise<string | null>;
  now: () => string;
  log: (entry: Record<string, string | number | boolean>) => void;
}

const BASE = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "x-robots-tag": "noindex, nofollow, noarchive",
};
const UI_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; " +
  "frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

const isUi = (p: string) => p === "/operator" || p.startsWith("/operator/");
const isApi = (p: string) => p.startsWith("/api/operator/");

/** Returns null when the path is not an operator path. Unauthenticated callers get a plain 404. */
export async function routeOperator(
  request: Request,
  env: OperatorRouteEnv,
  deps: OperatorRouteDeps,
): Promise<Response | null> {
  const { pathname } = new URL(request.url);
  if (!isUi(pathname) && !isApi(pathname)) return null;

  const operator = await deps.authenticate(request);
  if (!operator) return Response.json({ error: "not_found" }, { status: 404, headers: BASE });

  if (isApi(pathname)) {
    const resolution = await routeHeldResolution(request, env, { operator, ...deps });
    if (resolution) return resolution;
    if (!env.DB) return Response.json({ error: "not_configured" }, { status: 503, headers: BASE });
    if (pathname === "/api/operator/delivery-overview") {
      if (request.method !== "GET") {
        return Response.json(
          { error: "method_not_allowed" },
          { status: 405, headers: { ...BASE, allow: "GET" } },
        );
      }
      try {
        const overview = await withStorageDeadline(
          readDeliveryOverview(env.DB as OperatorD1, deps.now()),
        );
        return Response.json(overview, { headers: BASE });
      } catch {
        deps.log({ event: "operator", action: "delivery_overview", outcome: "unavailable" });
        return Response.json({ error: "storage_unavailable" }, { status: 503, headers: BASE });
      }
    }
    if (pathname === "/api/operator/delivery-held") {
      if (request.method !== "GET") {
        return Response.json(
          { error: "method_not_allowed" },
          { status: 405, headers: { ...BASE, allow: "GET" } },
        );
      }
      const query = new URL(request.url).searchParams;
      try {
        const held = await withStorageDeadline(
          readHeldDeliveries(env.DB as DeliveryD1, deps.now(), {
            limit: query.get("limit"),
            after: query.get("after"),
            afterId: query.get("afterId"),
          }),
        );
        return Response.json(
          canResolveHeld(env, operator) ? { ...held, resolutionEnabled: true } : held,
          { headers: BASE },
        );
      } catch (error) {
        if (error instanceof InvalidHeldDeliveryQuery) {
          return Response.json({ error: error.message }, { status: 400, headers: BASE });
        }
        deps.log({ event: "operator", action: "delivery_held", outcome: "unavailable" });
        return Response.json({ error: "storage_unavailable" }, { status: 503, headers: BASE });
      }
    }
    try {
      return await handleOperatorApi(request, {
        db: env.DB as OperatorD1,
        operator,
        now: deps.now,
        log: deps.log,
      });
    } catch (error) {
      // Read outages should not masquerade as missing records or expose storage details.
      // Leave unexpected write failures to the existing outer Worker error boundary.
      if (request.method !== "GET") throw error;
      deps.log({ event: "operator", action: "enquiry_read", outcome: "unavailable" });
      return Response.json({ error: "storage_unavailable" }, { status: 503, headers: BASE });
    }
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    return Response.json(
      { error: "method_not_allowed" },
      { status: 405, headers: { ...BASE, allow: "GET, HEAD" } },
    );
  }
  const asset = await env.ASSETS.fetch(request);
  const headers = new Headers(asset.headers);
  for (const [k, v] of Object.entries(BASE)) headers.set(k, v);
  headers.set("content-security-policy", UI_CSP);
  return new Response(asset.body, { status: asset.status, headers });
}
