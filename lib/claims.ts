/* Every measured number a home page may print, with what it was measured on.
   Each brand seed has its own words around them, so they live here once: a
   correction made here reaches all of them. */

export const KVWARDEN = {
  /** Quiet user's p99 time to first token, ms. */
  alone: 52.4,
  noLimit: 81.5,
  withLimit: 61.5,
  noLimitRatio: "1.56×",
  withLimitRatio: "1.17×",
  refused: "68%",
  regime: "1× A100, Llama-3.1-8B, vLLM 0.19.1, 300 s, first 10 s left out",
  sample: "one run per arm, n=310 to 311",
} as const;

export const MLXD = {
  /** Light user's median request on a busy Mac, seconds. */
  through: 9.4,
  direct: 43.3,
  regime: "one Mac, chip not recorded, gemma-3-12b on LM Studio",
  sample: "one 60 s run per arm, n=12",
} as const;
