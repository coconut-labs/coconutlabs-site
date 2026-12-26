import { NextResponse, type NextRequest } from "next/server";

/* The site's half of the hosted Ironwright console (ironwright issue #54).

   The console runs behind a Cloudflare Worker, and coconutlabs.org is served
   by Vercel, so the Worker sees Vercel's address for every visitor. The app
   limits sign-in tries per visitor, and the Worker believes the address
   Vercel passes on only when the request carries a key that this site and the
   Worker share. A rewrite in next.config.ts cannot add a header, so the mount
   lives here, and only here.

   Without the key this does nothing and the path stays a 404. To turn it on,
   set IRONWRIGHT_SITE_KEY in Vercel to the same value as the Worker secret,
   for Production only, and deploy. Never prefix it NEXT_PUBLIC_, and never set
   it on a host that is not Vercel: Vercel is what writes the address. */

const IRONWRIGHT_ORIGIN = "https://ironwright-platform.shrey77-wrk.workers.dev";
export const SITE_KEY_HEADER = "x-ironwright-site-key";

export function middleware(request: NextRequest) {
  // Anything but hex or base64url counts as unset. A key with a line break in
  // it would make headers.set throw, and the error text would log the key.
  const key = process.env.IRONWRIGHT_SITE_KEY?.trim() ?? "";
  if (!/^[\w-]+$/.test(key)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const headers = new Headers(request.headers);
  headers.set(SITE_KEY_HEADER, key);
  return NextResponse.rewrite(new URL(`${pathname}${search}`, IRONWRIGHT_ORIGIN), {
    request: { headers },
  });
}

// Only the console. No other page runs through here.
export const config = {
  matcher: ["/projects/ironwright/app/:path*"],
};
