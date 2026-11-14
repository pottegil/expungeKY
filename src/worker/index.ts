import { API_CSP, headersFor, withNoTransform } from "../shared/headers.ts";
import { handleApi, type ApiEnv } from "./api.ts";

export interface Env extends ApiEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
  SITE_ENV?: string;
}

// Privacy: this Worker must never log request bodies or anything a user typed.

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const response = url.pathname.startsWith("/api/")
      ? await handleApi(request, env)
      : await env.ASSETS.fetch(request);
    return withSiteHeaders(response, env.SITE_ENV, url.pathname.startsWith("/api/"));
  },
};

export function withSiteHeaders(response: Response, siteEnv: string | undefined, api = false): Response {
  const out = new Response(response.body, response);
  for (const [name, value] of Object.entries(api ? headersFor(siteEnv, API_CSP) : headersFor(siteEnv))) {
    out.headers.set(name, value);
  }
  out.headers.set("Cache-Control", withNoTransform(out.headers.get("Cache-Control")));
  return out;
}
