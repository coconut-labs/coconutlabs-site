/* What a page can ask a seed for a picture of. */
export type Subject = "ironwright" | "kvwarden" | "mlxd" | "coconut-os" | "demos" | "lost";

export type SeedObjectProps = {
  of: Subject;
  /** Above the fold: load it now. */
  eager?: boolean;
  /** A project page has room for labels on the object; a tile does not. */
  detail?: boolean;
};

export const SEED = process.env.SEED ?? "1";

/** The running Ironwright. Only the preview host has it for now. */
export const IRONWRIGHT_APP = process.env.STATIC_PREVIEW === "1" ? "/projects/ironwright/app/" : null;
