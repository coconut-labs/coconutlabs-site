import "./seed.css";
import { Bricolage_Grotesque, Instrument_Sans, Martian_Mono } from "next/font/google";

/* A toy maker's box: a heavy grotesque with ink traps, a plain text face, and a
   wide mono for the small print on the parts. */
const display = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin", "latin-ext"], display: "swap" });
const text = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin", "latin-ext"], display: "swap" });
const mono = Martian_Mono({ variable: "--font-martian", axes: ["wdth"], subsets: ["latin", "latin-ext"], display: "swap" });

export const fontClass = `${display.variable} ${text.variable} ${mono.variable}`;
