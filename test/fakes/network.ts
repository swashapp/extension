/* eslint-disable @typescript-eslint/no-explicit-any */
// Every network call in tests goes through here. An unmatched call throws, so
// a test can never reach the production endpoints in src/paths.ts.

export type Route = {
  match: (url: string, init: RequestInit) => boolean;
  reply: (url: string, init: RequestInit) => Response | Promise<Response>;
};

export const requests: { url: string; method: string; body: any }[] = [];
const routes: Route[] = [];

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** Adds a route; later routes win over earlier ones. */
export function route(
  match: string | RegExp | Route["match"],
  reply: Route["reply"],
): void {
  const matcher =
    typeof match === "function"
      ? match
      : (url: string) =>
          typeof match === "string" ? url.includes(match) : match.test(url);
  routes.unshift({ match: matcher, reply });
}

export function resetNetwork(): void {
  routes.length = 0;
  requests.length = 0;
}

export async function fakeFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const url = typeof input === "string" ? input : input.toString();
  let body: any = init.body;
  try {
    body = typeof body === "string" ? JSON.parse(body) : body;
  } catch {
    // keep raw body
  }
  requests.push({ url, method: init.method ?? "GET", body });
  const found = routes.find((r) => r.match(url, init));
  if (!found) throw new Error(`Unexpected network call in test: ${url}`);
  return found.reply(url, init);
}
