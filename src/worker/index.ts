/**
 * Worker entry. Static pages are served by Workers Static Assets; only /api/* runs this code
 * (see `run_worker_first` in wrangler.jsonc).
 */
import { STAGING_ENQUIRY_ORIGIN } from "../lib/enquiry/turnstile-contract";
import { handleEnquiry, type EnquiryEnv } from "./enquiry";
import { authenticateOperator, type OperatorAuthEnv } from "./operator-auth";
import { routeOperator } from "./operator-route";
import { createAccessKeyReader } from "./operator-keys";
import type { FetcherLike } from "./types";

interface Env extends EnquiryEnv, OperatorAuthEnv {
  ASSETS: FetcherLike;
}

const PRODUCTION_ENQUIRY_ORIGIN = "https://theweddingnest.in";
const accessKeys = createAccessKeyReader((input, init) => fetch(input, init));

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname, origin } = new URL(request.url);
    const operatorResponse = await routeOperator(request, env, {
      authenticate: (r) =>
        authenticateOperator(r, env, {
          keys: accessKeys,
          now: () => Math.floor(Date.now() / 1000),
        }),
      now: () => new Date().toISOString(),
      log: (entry) => console.log(JSON.stringify(entry)),
    }).catch(() =>
      Response.json(
        { error: "internal_error" },
        { status: 500, headers: { "cache-control": "no-store" } },
      ),
    );
    if (operatorResponse) return operatorResponse;
    if (pathname === "/api/enquiry") {
      try {
        // Staging is deliberately isolated. Every other enabled intake must be on
        // the canonical production host with a configured abuse-control binding.
        if (
          request.method === "POST" &&
          env.ENQUIRIES_ENABLED === "true" &&
          origin !== STAGING_ENQUIRY_ORIGIN &&
          (origin !== PRODUCTION_ENQUIRY_ORIGIN ||
            typeof env.ENQUIRY_RATE_LIMITER?.limit !== "function")
        ) {
          console.log(JSON.stringify({ event: "enquiry", outcome: "not_configured", status: 503 }));
          return Response.json(
            { error: "not_configured" },
            {
              status: 503,
              headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" },
            },
          );
        }
        return await handleEnquiry(request, env, {
          fetch: (input, init) => fetch(input, init),
          log: (entry) => console.log(JSON.stringify(entry)),
        });
      } catch {
        // Never surface or log the exception: it could carry request data. A fixed
        // JSON body replaces the platform's generic error page.
        console.log(JSON.stringify({ event: "enquiry", outcome: "internal_error", status: 500 }));
        return Response.json(
          { error: "internal_error" },
          {
            status: 500,
            headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" },
          },
        );
      }
    }
    if (pathname.startsWith("/api/")) {
      return Response.json(
        { error: "not_found" },
        { status: 404, headers: { "cache-control": "no-store" } },
      );
    }
    return env.ASSETS.fetch(request);
  },
};
