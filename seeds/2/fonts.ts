import "./seed.css";
import { DM_Mono, Hanken_Grotesk, Young_Serif } from "next/font/google";

/* The voice of a fruit crate: one fat old-style serif for the few big words,
   and a plain grotesque for everything that has to be read. */
const display = Young_Serif({ variable: "--font-young", subsets: ["latin", "latin-ext"], weight: "400", display: "swap" });
const text = Hanken_Grotesk({ variable: "--font-hanken", subsets: ["latin", "latin-ext"], display: "swap" });
const mono = DM_Mono({ variable: "--font-dm-mono", subsets: ["latin", "latin-ext"], weight: ["400", "500"], display: "swap" });

export const fontClass = `${display.variable} ${text.variable} ${mono.variable}`;
