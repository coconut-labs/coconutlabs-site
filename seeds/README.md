# Brand seeds

A seed is a whole look for the same site. `SEED=2 next build` picks the folder;
without it you get seed 1. Pages, copy with numbers in it, and demos are shared,
so a correction reaches every seed.

| File | What it gives |
|---|---|
| `brand.tsx` | `Mark` and `CHROME`. Safe in client code, so nothing else goes here. |
| `fonts.ts` | `fontClass` for `<html>` |
| `object.tsx` | `SeedObject`: the picture of each project, for heroes and tiles |
| `home.tsx` | `Home`, the home page down to the plain part |
| `seed.css` | token values, keyed on `:root[data-seed="N"]` |

`headline.ts` holds the home page's first line; the deploy script looks for it in
the build. Numbers come from `lib/claims.ts` and the part under each project's
words from `components/home/Step.tsx`, never from a seed.

Import them as `@seed/brand` and so on. Heavy files go in `public/seeds/N/`, and
the preview build drops the other seeds' folders.

| Seed | Idea | Object |
|---|---|---|
| 1 | Software, cut open | one ring in each project's material |
| 2 | Get to the good part | a coconut that comes apart in four layers, modelled in Blender (`scripts/brand/seed2/`) |
| 3 | Everybody gets a turn | a marble machine, a live 3D model in the page (`scripts/brand/seed3/`, three.js) |

Everything with a shape answers a hand: it leans to the pointer, turns when it
is dragged, and comes back. `lib/turn.ts` is the one place that decides how, and
an object uses it through `components/brand/Turntable.tsx` (rendered pictures),
`Turned.tsx` (a flat drawing) or `seeds/3/Porthole.tsx` (the live model).
`tests/seeds/turn.spec.ts` drags every object on every page and compares the
picture before and after. With reduced motion or Save-Data nothing turns and
none of it is downloaded.

Nothing is shown larger than it was rendered. Masters are 3840 px wide, or 2400
px square for a picture that turns, and every smaller file comes from them.
`tests/seeds/sharp.spec.ts` holds the pages to that on a 3456 px laptop and a 4K
monitor. A turning object is 25 pictures, 2.5 degrees apart, and one sheet of
depths, from which `lib/spin.ts` makes every angle in between.

| Seed | Render | Then |
|---|---|---|
| 1 | `scripts/brand/render-ring.cjs`, stills and `turn` | it writes the pages' files itself |
| 2 | `scripts/brand/seed2/coconut.py`, film, `turn` and `depth` | `scripts/brand/seed2/encode.cjs FRAMES public/seeds/2` |
| 3 | `scripts/brand/seed3/machine.py -- still` | `scripts/brand/seed3/stills.cjs MASTERS public/seeds/3/still` |
| 3 | `scripts/brand/seed3/machine.py -- glb` | `npx @gltf-transform/cli@4 meshopt in.glb public/seeds/3/machine.glb --level high`, 5 MB to 1.1 |

`scripts/rebrand-deploy.mjs seed 2` puts one on rebrand.coconutlabs.org.
