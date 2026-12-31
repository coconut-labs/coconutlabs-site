import { drawsInSoftware } from "./gpu";
import { MOST } from "./turn";

/* A thing rendered from a few places around it, drawn from any place between.

   Mixing two neighbouring pictures shows everything twice. So each picture
   comes with how near every part of it is, and its parts are moved to where
   they would be from the wanted place. Two pictures moved to the same place
   line up, and mixing those only mixes their light.

   Every page has one graphics context for this, however many things it shows.
   Without a graphics card the nearest picture is shown as it is. */

export type Spin = {
  /** `dir/WIDTH/NN.avif`, and `dir/deep.avif` with the depths of all of them. */
  dir: string;
  /** How many, evenly from MOST degrees one way to MOST the other. */
  frames: number;
  /** The widths there are, small to large. */
  sizes: readonly number[];
  /** The camera, as coconut.py prints it: degrees above, the scale at the
      middle of the thing (half the picture is 1), and one over its distance. */
  view: { up: number; k: number; inv: number };
};

/** deep.avif: five across, and from this far behind the middle to this far before it. */
const ACROSS = 5;
const NEAR = 1.6;
/** A picture may be shown this much larger than it is. On a phone's fine screen nobody can tell. */
const GROW = 1.15;

/** Which width to show at a size, and the one to show until that is in. */
export function widthsFor(sizes: readonly number[], size: number): { sharp: number; quick: number } {
  const i = sizes.findIndex((s) => s * GROW >= size);
  const at = i < 0 ? sizes.length - 1 : i;
  return { sharp: sizes[at]!, quick: sizes[Math.max(0, at - 1)]! };
}

/** What to draw at a place `f` (in pictures) out of those that are there. */
export function pickFrames(have: readonly number[], f: number): { a: number; b: number; mix: number } | null {
  let a: number | null = null;
  let b: number | null = null;
  for (const n of have) {
    if (n <= f && (a === null || n > a)) a = n;
    if (n >= f && (b === null || n < b)) b = n;
  }
  if (a === null && b === null) return null;
  if (a === null || b === null || a === b) return { a: (a ?? b)!, b: (a ?? b)!, mix: 0 };
  // Far from one and next to the other, the far one has nothing to add.
  if (b - a > 1.01) return f - a <= b - f ? { a, b: a, mix: 0 } : { a: b, b, mix: 0 };
  return { a, b, mix: f - a };
}

const VERT = `#version 300 es
out vec2 q;
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);q=p*2.-1.;gl_Position=vec4(q,0,1);}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 q; out vec4 o;
uniform sampler2D picA,picB,deep;
uniform vec4 view;          // cos and sin of the height, k, inv
uniform vec3 a,b;           // its place on the depth sheet, and how far to turn it
uniform float mixed,rows;
vec2 uv(vec2 s){return vec2(s.x+1.,1.-s.y)*.5;}
float near(vec2 s,vec2 cell){vec2 u=clamp(uv(s),.004,.996);return (textureLod(deep,(cell+u)/vec2(${ACROSS}.,rows),0.).r*2.-1.)*${NEAR.toFixed(1)};}
// The place in the picture of the part that is at q once the thing is turned.
vec2 from(vec3 f){
  vec2 s=q;
  if(f.z==0.)return s;
  for(int i=0;i<5;i++){
    float z=near(s,f.xy);
    vec3 P=vec3(s*(1.-z*view.w)/view.z,z);
    vec3 R=P+f.z*vec3(view.x*P.z-view.y*P.y,view.y*P.x,-view.x*P.x);
    s+=q-view.z*R.xy/(1.-R.z*view.w);
  }
  return s;
}
vec4 look(sampler2D t,vec3 f){vec2 s=from(f);vec4 c=texture(t,uv(s),-.35);return max(abs(s.x),abs(s.y))>1.?vec4(0):c;}
void main(){o=look(picA,a);if(mixed>0.)o=mix(o,look(picB,b),mixed);}`;

type Shared = { cv: HTMLCanvasElement; gl: WebGL2RenderingContext; at: (name: string) => WebGLUniformLocation | null };
let shared: Shared | null | undefined;
let users = 0;

function open(): Shared | null {
  if (shared !== undefined) return shared;
  shared = null;
  const cv = document.createElement("canvas");
  const gl = cv.getContext("webgl2", { alpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
  if (!gl || drawsInSoftware(gl)) return null;
  const prog = gl.createProgram();
  for (const [kind, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindVertexArray(gl.createVertexArray());
  const places = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(prog, name));
    return places.get(name)!;
  };
  gl.uniform1i(at("picA"), 0);
  gl.uniform1i(at("picB"), 1);
  gl.uniform1i(at("deep"), 2);
  return (shared = { cv, gl, at });
}

function leave() {
  if (--users > 0) return;
  shared?.gl.getExtension("WEBGL_lose_context")?.loseContext();
  shared = undefined;
}

type Pic = { tex: WebGLTexture | null; bmp: ImageBitmap | null };

export class Spinner {
  /** Goes up whenever there is something new to draw. */
  version = 0;
  private pics = new Map<number, Map<number, Pic>>();
  private busy = new Set<string>();
  private bad = new Set<string>();
  private deep: WebGLTexture | null = null;
  private stop = new AbortController();
  private g: Shared | null;

  /** `changed` is called when there is something new to draw, or nothing any more. */
  constructor(
    readonly spin: Spin,
    private changed: () => void,
  ) {
    users++;
    this.g = open();
    this.g?.cv.addEventListener("webglcontextlost", this.lost);
    for (const s of spin.sizes) this.pics.set(s, new Map());
    if (this.g) {
      this.fetch(`${spin.dir}/deep.avif`)
        .then((bmp) => {
          this.deep = this.upload(bmp, false);
          bmp.close();
          this.news();
        })
        .catch(() => {});
    }
  }

  private lost = () => {
    this.g = null;
    this.deep = null;
    for (const m of this.pics.values()) m.clear();
    this.stop.abort();
    this.news();
  };

  private news() {
    this.version++;
    this.changed();
  }

  private async fetch(url: string): Promise<ImageBitmap> {
    const r = await fetch(url, { signal: this.stop.signal });
    if (!r.ok) throw new Error(url);
    const bmp = await createImageBitmap(await r.blob());
    if (this.stop.signal.aborted) {
      bmp.close();
      throw new Error("gone");
    }
    return bmp;
  }

  private upload(bmp: ImageBitmap, mips: boolean): WebGLTexture | null {
    if (!this.g) return null;
    const { gl } = this.g;
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    return tex;
  }

  private drop(p: Pic) {
    p.bmp?.close();
    if (p.tex) this.g?.gl.deleteTexture(p.tex);
  }

  private load(width: number, n: number, f: number, keep: number) {
    const key = `${width}/${n}`;
    const have = this.pics.get(width)!;
    if (have.has(n) || this.busy.has(key) || this.bad.has(key)) return;
    this.busy.add(key);
    this.fetch(`${this.spin.dir}/${width}/${String(n).padStart(2, "0")}.avif`)
      .then((bmp) => {
        this.busy.delete(key);
        const tex = this.upload(bmp, true);
        if (tex) bmp.close();
        have.set(n, { tex, bmp: tex ? null : bmp });
        while (have.size > keep) {
          const far = [...have.keys()].reduce((x, y) => (Math.abs(y - f) > Math.abs(x - f) ? y : x));
          this.drop(have.get(far)!);
          have.delete(far);
        }
        this.news();
      })
      .catch(() => {
        this.busy.delete(key);
        this.bad.add(key);
      });
  }

  private loading(width: number) {
    let n = 0;
    for (const k of this.busy) if (k.startsWith(`${width}/`)) n++;
    return n;
  }

  /** Asks for what a turn at a size needs, and no more than is on its way. */
  private want(f: number, size: number) {
    const { sharp, quick } = widthsFor(this.spin.sizes, size);
    const last = this.spin.frames - 1;
    const near = [Math.round(f), Math.floor(f), Math.ceil(f)];
    if (quick !== sharp) {
      const ahead = f === last / 2 ? near : [...near, near[0]! - 1, near[0]! + 1, near[0]! - 2, near[0]! + 2];
      for (const n of ahead) if (n >= 0 && n <= last && this.loading(quick) < 4) this.load(quick, n, f, quick > 700 ? 11 : 25);
    }
    for (const n of near) if (this.loading(sharp) < 2) this.load(sharp, n, f, sharp > 1300 ? 5 : 11);
  }

  /** Draws it, turned from -1 to 1, in a square of `size` pixels. Returns how
      wide the picture it was drawn from is, or 0 if there was none yet. */
  paint(ctx: CanvasRenderingContext2D, turn: number, x: number, y: number, size: number, least = 0): number {
    const { frames, view, sizes } = this.spin;
    const f = ((turn + 1) / 2) * (frames - 1);
    this.want(f, size);
    if (this.g && !this.deep) return 0;

    // The sharp ones if they are close enough, or whatever is closest.
    const { sharp, quick } = widthsFor(sizes, size);
    let width = sharp;
    let pick = pickFrames([...this.pics.get(sharp)!.keys()], f);
    if (!pick || Math.abs(pick.a - f) > 1.01) {
      const other = pickFrames([...this.pics.get(quick)!.keys()], f);
      if (other && (!pick || Math.abs(other.a - f) < Math.abs(pick.a - f))) [pick, width] = [other, quick];
    }
    if (!pick || width < least) return 0;
    const from = this.pics.get(width)!;
    const [a, b] = [from.get(pick.a)!, from.get(pick.b)!];

    if (!this.g) {
      const near = pick.mix > 0.5 ? b : a;
      if (!near.bmp) return 0;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(near.bmp, x, y, size, size);
      return width;
    }

    const { cv, gl, at } = this.g;
    const px = Math.min(4096, Math.round(size));
    if (cv.width < px) cv.width = cv.height = px;
    gl.viewport(0, 0, px, px);
    [a.tex, b.tex, this.deep].forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    });
    const up = (view.up * Math.PI) / 180;
    const step = (((2 * MOST) / (frames - 1)) * Math.PI) / 180;
    const cell = (n: number) => [n % ACROSS, Math.floor(n / ACROSS), (f - n) * step] as const;
    gl.uniform4f(at("view"), Math.cos(up), Math.sin(up), view.k, view.inv);
    gl.uniform3f(at("a"), ...cell(pick.a));
    gl.uniform3f(at("b"), ...cell(pick.b));
    gl.uniform1f(at("mixed"), pick.mix);
    gl.uniform1f(at("rows"), Math.ceil(frames / ACROSS));
    gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    ctx.drawImage(cv, 0, cv.height - px, px, px, x, y, size, size);
    return width;
  }

  close() {
    this.stop.abort();
    this.g?.cv.removeEventListener("webglcontextlost", this.lost);
    for (const m of this.pics.values()) for (const p of m.values()) this.drop(p);
    if (this.deep) this.g?.gl.deleteTexture(this.deep);
    leave();
  }
}
