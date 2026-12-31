import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "@vercel/og";
import { getAllPosts } from "@/lib/content";

/* Social cards, drawn at build time: one for the site and one per post. They
   were a function that took a title from the query string, so anyone could
   print any sentence on a Coconut Labs card. Now a card exists only for a
   page that does. The old /api/og address redirects here (next.config.ts). */
export const dynamic = "force-static";
export const dynamicParams = false;

const HOME = "home";

export async function generateStaticParams() {
  const posts = await getAllPosts();
  return [HOME, ...posts.map((p) => p.slug)].map((name) => ({ card: `${name}.png` }));
}

const asset = (name: string) => readFile(path.join(process.cwd(), "app", "og", name));

export async function GET(_: Request, { params }: { params: Promise<{ card: string }> }) {
  const slug = (await params).card.replace(/\.png$/, "");
  const [font, ring, posts] = await Promise.all([asset("Archivo-Medium.ttf"), asset("ring.png"), getAllPosts()]);
  const post = posts.find((p) => p.slug === slug);
  const title = post?.title ?? "Software,\ncut open.";
  const size = title.length > 70 ? 54 : title.length > 40 ? 64 : 92;

  return new ImageResponse(
    (
      <div
        style={{
          background: "#130E0A",
          color: "#F3ECE2",
          display: "flex",
          fontFamily: "Archivo",
          height: "100%",
          position: "relative",
          width: "100%",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt=""
          height={540}
          src={`data:image/png;base64,${ring.toString("base64")}`}
          style={{ position: "absolute", right: 24, top: 45 }}
          width={540}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            height: "100%",
            justifyContent: "space-between",
            padding: "64px 0 60px 68px",
            width: 620,
          }}
        >
          <div style={{ display: "flex", fontSize: 34, letterSpacing: "-0.02em" }}>Coconut Labs</div>
          <div style={{ display: "flex", fontSize: size, letterSpacing: "-0.036em", lineHeight: 1.02, whiteSpace: "pre-wrap" }}>{title}</div>
          <div style={{ color: "#A09384", display: "flex", fontSize: 24 }}>
            {post ? `coconutlabs.org · ${post.date}` : "coconutlabs.org"}
          </div>
        </div>
      </div>
    ),
    { fonts: [{ data: font, name: "Archivo", weight: 500 }], height: 630, width: 1200 },
  );
}
