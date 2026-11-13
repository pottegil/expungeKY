import { headersFor } from "../shared/headers.ts";

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  SITE_ENV?: string;
}

// Privacy: this Worker must never log request bodies or anything a user typed.

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const response = url.pathname.startsWith("/api/")
      ? Response.json({ error: "Not found" }, { status: 404 })
      : await env.ASSETS.fetch(request);
    return withSiteHeaders(response, env.SITE_ENV);
  },
};

export function withSiteHeaders(response: Response, siteEnv: string | undefined): Response {
  const out = new Response(response.body, response);
  for (const [name, value] of Object.entries(headersFor(siteEnv))) {
    out.headers.set(name, value);
  }
  return out;
}
