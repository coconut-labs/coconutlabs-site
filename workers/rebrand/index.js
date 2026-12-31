/* The front of rebrand.coconutlabs.org. It does two things.

   Seeds. Each brand seed is a whole build of the site in its own assets-only
   Worker, coconutlabs-seed-1 and up. This one picks which of them answers:
   ?seed=2 sets it for the visitor, ?seed=live goes back, and LIVE_SEED is what
   everybody else gets. So a seed ships and rolls back alone, and changing the
   live one is a change to one number here. /_seeds says what there is, which is
   where components/shell/SeedSwitch.tsx gets its buttons.

   Ironwright. /projects/ironwright/app is the running product, forwarded to
   IRONWRIGHT_ORIGIN with the path unchanged. */

const APP = "/projects/ironwright/app";
const WAKE_MS = 3500;
const RETRY_SECONDS = 4;

export function seeds(env) {
  return Object.keys(env)
    .map((k) => /^SEED_(\d+)$/.exec(k)?.[1])
    .filter(Boolean)
    .sort((a, b) => a - b);
}

function cookieSeed(request) {
  return /(?:^|;\s*)seed=(\d+)(?:;|$)/.exec(request.headers.get("cookie") || "")?.[1];
}

function pick(request, env) {
  const known = seeds(env);
  return [cookieSeed(request), String(env.LIVE_SEED), known[0]].find((s) => known.includes(s));
}

function choose(url, env) {
  const asked = url.searchParams.get("seed");
  if (asked === null) return null;
  url.searchParams.delete("seed");
  // "//host/x" as a Location is another site, so a path starts with one slash.
  const path = url.pathname.replace(/^[/\\]+/, "/");
  const headers = new Headers({ location: path + url.search, "cache-control": "no-store" });
  if (seeds(env).includes(asked)) {
    headers.set("set-cookie", `seed=${asked}; Path=/; Max-Age=2592000; SameSite=Lax; Secure`);
  } else {
    headers.set("set-cookie", "seed=; Path=/; Max-Age=0; SameSite=Lax; Secure");
  }
  return new Response(null, { status: 302, headers });
}

async function site(request, env) {
  const seed = pick(request, env);
  const answer = await env[`SEED_${seed}`].fetch(request);
  const out = new Response(answer.body, answer);
  out.headers.set("x-seed", seed);
  // The same address is a different page in another seed, so nothing but the
  // content-hashed files may be reused without asking.
  const { pathname } = new URL(request.url);
  if (/^\/seeds\/\d+\//.test(pathname) && answer.ok) {
    // A seed's film and model carry its number, so they are the same for all.
    out.headers.set("cache-control", "public, max-age=86400");
  } else if (!pathname.startsWith("/_next/static/")) {
    out.headers.set("cache-control", "no-cache");
    out.headers.append("vary", "cookie");
  }
  return out;
}

const page = (title, text, refresh) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${refresh ? `<meta http-equiv="refresh" content="${RETRY_SECONDS}">` : ""}
<title>${title}</title>
<style>
  :root { --bg: #B90B1B; --ink: #FFF3D6; --rule: rgba(255, 243, 214, .38); }
  body { background: var(--bg); color: var(--ink); font: 17px/1.55 Archivo, ui-sans-serif, system-ui, sans-serif;
         margin: 0; min-height: 100vh; display: grid; align-content: center; padding: 0 clamp(20px, 4.4vw, 72px); }
  h1 { font-size: clamp(2.4rem, 6vw, 5rem); font-weight: 500; letter-spacing: -.035em; line-height: 1; margin: 0 0 1rem; }
  p { margin: 0; max-width: 34rem; }
  a { color: inherit; text-underline-offset: .2em; }
  .bar { height: 1px; background: var(--rule); margin-top: 2.5rem; overflow: hidden; }
  .bar i { display: block; height: 100%; width: 30%; background: var(--ink); animation: go 2.4s cubic-bezier(.4, 0, .2, 1) infinite; }
  @keyframes go { from { transform: translateX(-100%); } to { transform: translateX(340%); } }
  @media (prefers-reduced-motion: reduce) { .bar i { animation: none; } }
</style>
</head>
<body><main role="status"><h1>${title}</h1><p>${text}</p>${refresh ? '<div class="bar"><i></i></div>' : ""}</main></body>
</html>
`;

function waiting(request, status, title, text, refresh) {
  const headers = { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" };
  if (refresh) headers["retry-after"] = String(RETRY_SECONDS);
  if ((request.headers.get("accept") || "").includes("text/html")) {
    headers["content-type"] = "text/html; charset=utf-8";
    return new Response(page(title, text, refresh), { status, headers });
  }
  return Response.json({ status: refresh ? "starting" : "off" }, { status, headers });
}

const starting = (request) =>
  waiting(request, 503, "Ironwright is waking up", "It sleeps when nobody is using it. This takes a few seconds, and the page opens by itself.", true);
const off = (request) =>
  waiting(request, 503, "Ironwright is switched off", 'The demo is not running right now. <a href="/projects/ironwright">Read how it works</a> instead.', false);

async function ironwright(request, env, ctx, url) {
  if (!env.IRONWRIGHT_ORIGIN) return off(request);
  const headers = new Headers(request.headers);
  // The app sets its own limits by address and must not believe one we pass on.
  for (const name of [...headers.keys()]) if (/^(cf-|x-forwarded-|x-real-ip)/.test(name)) headers.delete(name);
  const asking = fetch(new URL(url.pathname + url.search, env.IRONWRIGHT_ORIGIN), {
    method: request.method,
    headers,
    body: request.body,
    redirect: "manual",
  });
  // Only a page load gives up waiting. The request carries on and wakes the
  // container, and the page asks again.
  const navigating = request.method === "GET" && (headers.get("accept") || "").includes("text/html");
  let answer;
  try {
    answer = await (navigating
      ? Promise.race([asking, new Promise((done) => setTimeout(done, WAKE_MS, null))])
      : asking);
  } catch {
    return starting(request);
  }
  if (!answer) {
    ctx.waitUntil(asking.catch(() => {}));
    return starting(request);
  }
  // Modal's own answer for an app that has been stopped is plain text.
  if (answer.status === 404 && (await isStopped(answer))) return off(request);
  const out = new Response(answer.body, answer);
  out.headers.set("x-robots-tag", "noindex, nofollow");
  return out;
}

async function isStopped(answer) {
  if ((answer.headers.get("content-type") || "").includes("json")) return false;
  return (await answer.clone().text()).startsWith("modal-http:");
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === APP || url.pathname.startsWith(`${APP}/`)) return ironwright(request, env, ctx, url);
    if (url.pathname === "/_seeds") {
      return Response.json(
        { seeds: seeds(env), live: String(env.LIVE_SEED), showing: pick(request, env) },
        { headers: { "cache-control": "no-store" } },
      );
    }
    return choose(url, env) || site(request, env);
  },
};
