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

`scripts/rebrand-deploy.mjs seed 2` puts one on rebrand.coconutlabs.org.
