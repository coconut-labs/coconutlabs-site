import { Archivo, IBM_Plex_Mono } from "next/font/google";

/* One face, two widths. Archivo carries everything that is read. At normal
   width and weight 400 to 500 it stays out of the way; at 125% width and
   weight 800 it is the one loud word on a page. Both come out of the same
   variable file, so the loud voice costs no second download.
   Plex Mono is the label on the specimen: units, states, commands. */

export const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  display: "swap",
});

export const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  display: "swap",
});
