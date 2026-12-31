# Coconut Labs Design System, v2.0

v2.0 (2026-12-30) replaces the v1 look. The voice rules, the figure rules and
the honesty rules carry over unchanged. This catalog is the source of truth for
coconutlabs.org; the other surfaces (masterclass, shreypatel, coconutos.org)
are still on v1 until each one is moved. Changes need a version bump here and a
note in the commit that bumps it. `scripts/design-lint.mjs` enforces the
mechanical rules and `tests/visual/` the rendered result.

## 0. The idea

The lab opens a system up and labels what is inside. So the site does too. One
object, a halved coconut seen from the cut side, is on every important screen,
in the material of the project it stands for.

Five design kits went into it. Each has one job, so the result is one theme and
not five:

| Kit | Job here |
|---|---|
| Origins Of | the base: warm black and cream, one closed ring, quiet type |
| UX Surgery | the bench: a tick dial, thin readings, one orange that means live or measured |
| Seguro | the specimen: Ironwright's red field, `label: value` data, one loud word |
| Rose Petal | the drawing: construction guides and handles left visible, on white |
| NullMotion | the stage: black, copper light, one large figure per screen, for mlxd |

Left out on purpose: the soft raised surfaces, the page-long scroll effects,
the custom cursors, and everything that is those studios' own (names, marks,
copy, jokes).

## 1. Tokens (authoritative source: styles/tokens.css)

| Token | Light | Dark | Role |
|---|---|---|---|
| --bg-0 | #F6F5F4 | #130E0A | page ground |
| --bg-1 | #FFFFFF | #1E1812 | panel |
| --bg-2 | #ECEAE8 | #18120D | recess, code |
| --bg-3 | #E3E0DD | #261E17 | deepest recess |
| --ink-0 | #130E0A | #F3ECE2 | primary text, solid buttons |
| --ink-1 | #463E37 | #C8BDAF | body text |
| --ink-2 | #655C54 | #A09384 | metadata |
| --accent | #AE3D0B | #F26E30 | orange as text or underline |
| --accent-fill | #D94A10 | #F26E30 | orange as a mark: ticks, bars |
| --success | #3A6549 | #93B98F | passing status only |
| --danger | #A3122A | #F28B95 | failing status and corrections only |
| --rad | 2px | 2px | every radius except the ring |

Orange means a measurement of ours, something live, or something to press. A
baseline (FIFO, solo) is ink, never orange and never red.

### Grounds

`.ground.ground-<name>` re-scopes the same token names for its subtree, in both
schemes. A component does not know which ground it is on.

| Ground | Light | Dark | Whose |
|---|---|---|---|
| ink | #EDE8E1 | #130E0A | the lab: header, footer, hero, Coconut OS |
| red | #B90B1B | #22070A | Ironwright |
| bench | #E3E4E8 | #15161A | KVWarden |
| copper | #F2E4D8 | #0B0908 | mlxd |
| white | #F7F7F8 | #0C0D10 | demos, drawings, the 404 |

A project keeps its ground everywhere it has a hero or a tile. Reading pages
use the reader's own scheme and no ground.

The theme button has two states, and one press changes every ground on the
page. tests/e2e/shell.spec.ts checks each of them. A ground that looks the same
in both schemes is a bug.

`@theme inline` in app/globals.css is load-bearing: without it Tailwind
utilities read the value a token had on `:root` and grounds do nothing.

## 2. The ring (lib/brand/ring.ts)

Outer circle R 100. Hollow r 66, centre 13 right and 3 up. Frame 212 units.
Flat (`Mark`), dial (`RingGauge`), drawing (`RingConstruction`), specimen
(`RingSpecimen`) and the three renders in `public/brand/` all use these numbers,
so they register to the pixel. The dial maps 0 to 100 ms clockwise from the top,
one tick per millisecond.

Do not put a photo in it, spin it, or use it as a bullet.

## 3. Type

- Archivo for everything read, IBM Plex Mono for code, specimen data and the
  small print under a number. Both are OFL and self-hosted by next/font.
- Headings weight 500, tracking -0.02 to -0.045em, tighter as they grow.
- `.loud` (width 125, weight 800, capitals): one word per page at most.
- `.reading` (weight 300, tabular): numbers that are the point of the screen.
- Labels are sentence case. No tracked capitals. Nothing under 12px in HTML.
- Body 17px / 1.65 in posts, measure 68ch.

## 4. Shape and space

- Rows with a hairline between them, not cards. A panel (bg-1, 1px rule) is for
  something you operate or a table of artifacts.
- No shadows, gradients, blur or glass. Print grain on the red ground only.
- No eyebrow above a title that says the same thing as the title.
- No icon libraries. Glyphs: ● live, ○ open, ✓ pass, ✕ fail, always with a word.

## 5. Motion

- Scenes (`components/brand/Scene.tsx`): the ring is `position: fixed` inside a
  section with `clip-path: inset(0)`, so scrolling cuts it from one material to
  the next. CSS only. An ancestor with a transform breaks it.
- One entry per scene, and it is what that thing does: the specimen gets its
  labels, the dial takes its reading, the drawing is drawn. Up to 1400 ms, once.
- Everything with a shape answers a hand (`lib/turn.ts`): it leans to the
  pointer or the scroll, turns up to 30 degrees when dragged, and springs back.
  Things in one run of scenes share one turn, so the cut between two materials
  still lines up. Only the object moves, never the words. On a touch screen a
  sideways swipe turns it and an upward one still scrolls.
- No picture is shown larger than it was rendered, at rest or in the hand, up to
  a 4K screen (`tests/seeds/sharp.spec.ts`).
- Controls answer in under 200 ms. The dial's change of reading takes 900 ms.
- Reduced motion: everything is complete on load, and the reading changes at
  once. Without script everything is visible.
- Under 900px wide or 560px tall the ring sits in the flow above the text.

## 6. Voice (enforced in copy review, linted where mechanical)

- No em dashes in prose. Comma, colon, period, or parentheses.
- No AI cadence: delve, moreover, tapestry, leverage-as-verb, unlock,
  paradigm, "at scale" as decoration, "not just X but Y".
- Numbers always travel with their regime (hardware, n, version, duration).
- The word "blog" never describes our writing. syn1 is only ever "syn1".

## 7. Component idioms

- Specs (`components/brand/Specs.tsx`): `label: value` rows. A project's state
  word comes from `lib/estate.ts` and nowhere else.
- Plot card: series left, conditions right, bars, then the provenance line.
- Honesty panel: danger-bordered panel titled "what this does not show".
- Reproduce bar: mono command + copy button that swaps to "✓ copied" for 1.4s.
- Dark plate: #130E0A contained figure ground for **working drawings and brand
  marks** in both themes, with a mono caption bottom-left. v1.1 narrowed this
  from "diagrams" to "working drawings": the plate pins its inks (see
  `components/drawings/inks.ts`) so a drawing looks identical in light and
  dark, which is right for a construction document and wrong for a teaching
  figure sitting inside a reading column. The three drawings at `/drawings`
  stay on the plate; they are a separate genre.
- Inline teaching figures ride the theme. Their ink set is seven names defined
  once in `styles/figure-tokens.css`, all aliases of tokens above, no new
  colors: `--fig-ink` (--ink-0), `--fig-dim` (--ink-2), `--fig-rule` (--rule),
  `--fig-accent` (--accent), `--fig-well` (--bg-2), `--fig-pass` (--success),
  `--fig-fail` (--danger). One accent per figure: the accent marks the single
  quantity the figure exists to show, and if a figure needs a second accent it
  needs to be two figures. `--fig-pass` and `--fig-fail` mark tick and cross
  rows only, never a series.
- Figure taxonomy: six primitives (`map`, `flow`, `timeline`, `dist`,
  `states`, `stack`) and two combinators (`ab`, `scrub`). One renderer,
  `lib/figures/`, shared by the React components and the vanilla string
  emitter so a figure is identical on the Next app, a standalone HTML page,
  and the book build.
- Figure honesty: every figure carries a `claim` of `measured`, `reported`,
  `illustrative`, or `schematic`. The renderer refuses to build without it.
  `measured` additionally requires `conditions` and `provenance`; `reported`
  requires `source`. Caption row 1 is `fig-<surface>-<nn> · <what it shows>`
  left and the grade slot right; row 2 is the provenance line, measured only.
  A figure may assert exactly what the prose beside it may assert.
- Figure interaction: one control, a native `<input type="range">` step rail.
  No play button, no hover tooltips, no click targets inside the SVG. Stepping
  is visibility, not computation: every step's geometry ships in one SVG and
  the runtime moves one attribute. Without JS a figure renders at its
  `staticStep` with no rail; under `prefers-reduced-motion` the 140 ms
  cross-fade goes to 0 ms and the rail still works.
- DemoShell: scenario line, preset buttons, run affordance, aria-live outcome
  banner in plain words.
- Details/summary accordions for progressive disclosure; first open on
  desktop, all closed on mobile.

## 8. Enforcement

- `npm run lint:design` (scripts/design-lint.mjs): fails the gate on a figure
  spec with no `claim`, a `measured` spec with no `conditions` or
  `provenance`, a spec naming a color literal, more than one accent in one
  figure, and a rendered radius other than 2px. It also fails on raw hex
  outside tokens.css/plate exceptions, em dashes in prose strings,
  icon-library imports, border-radius literals, retired-palette values,
  font-family
  literals outside the token file.
- `npm run test:visual` (tests/visual/visual.spec.ts): pixel-deterministic
  screenshots of every stable route at 1440x900 and 375x812, light and dark,
  maxDiffPixels 0 AND per-pixel threshold 0 against committed baselines
  (threshold 0 matters: pixelmatch's default 0.2 ignores low-contrast
  changes and once passed a whole dark-theme background swap). Motion
  disabled via reduced motion; fonts awaited; deviceScaleFactor 1.
- The home hero shows two counts that the nightly job rewrites. The
  spec pins those two numbers (`data-nightly`) and compares everything else.
- Baseline update is a deliberate act: `npm run test:visual -- --update-snapshots`
  plus a commit message explaining what changed visually and why.
- The committed baselines are still v1. They are retaken when v2 goes to
  coconutlabs.org, not before, so `main` keeps a working gate until then.
