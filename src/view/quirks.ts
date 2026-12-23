/**
 * The quirks as short jokes (docs/design/06_prototype.md, "Species"): a
 * one-shot move of the critter, one or two props and a puff of particles. The
 * critter stays on its simulated spot; only its pose moves.
 */
import { Group, Mesh, Vector3 } from "three";
import type { CritterModel, Reaction } from "./critterModels";
import type { Effects, ParticleKind } from "./effects";
import { TOY } from "./gadgetModels";
import { type JokeShape, jokeShape } from "./gadgets/jokeShapes";

/** `u` runs from 0 to 1 over the joke, `t` is seconds. */
type Move = (props: Mesh[], u: number, t: number) => void;

interface Joke {
  react: Reaction;
  seconds: number;
  props: JokeShape[];
  move: Move;
  /** Its props touch the critter: they stay where they are. */
  held?: true;
  /** Particles at the start and at these shares of the joke. */
  puff?: {
    kind: ParticleKind;
    at: number[];
    amount?: number;
    colour?: number;
  };
}

/** Props are drawn this much larger than life, and moves are that much bigger. */
const PROP_SIZE = 1.8;
const MOVE_SIZE = 1.6;
/** Props at the side stand this much further off, clear of the critter. */
const PROP_REACH = 1.3;

/** Pops up, stays, pops away. */
const pop = (u: number, a = 0.14, b = 0.84) => {
  if (u <= 0 || u >= 1) return 0;
  if (u < a) {
    const k = u / a;
    return k * (1 + 0.5 * Math.sin(k * Math.PI));
  }
  return u > b ? (1 - u) / (1 - b) : 1;
};
const show = (m: Mesh | undefined, k: number) => {
  if (!m) return;
  m.visible = k > 0.01;
  if (m.visible) m.scale.setScalar(k * PROP_SIZE);
};
const arc = (u: number) => Math.sin(Math.min(1, Math.max(0, u)) * Math.PI);

/** Three bites, each making the treat smaller. */
const munch: Move = ([m], u, t) => {
  if (!m) return;
  const bites = Math.min(3, Math.floor(Math.max(0, u - 0.3) / 0.17));
  m.position.set(0.5, 0.42 + 0.35 * arc(u / 0.24), -0.42);
  m.rotation.set(0, t * 2, 0.12 * Math.sin(t * 20));
  show(m, pop(u) * (1.35 - 0.33 * bites));
};

/** Dizzy stars turning over the head. */
const dizzy: Move = ([m], u, t) => {
  m?.position.set(0, 1.12, -0.24);
  if (m) m.rotation.y = t * 7;
  show(m, pop(u) * 1.15);
};

const JOKES: Record<string, Joke> = {
  "log-ride": {
    react: "wobble",
    seconds: 1.4,
    props: ["log"],
    move: ([m], u, t) => {
      m?.position.set(0, 0.04, -0.5);
      if (m) m.rotation.x = -t * 12;
      show(m, pop(u) * 1.25);
    },
    puff: { kind: "splash", at: [0, 0.4] },
  },
  "snack-stop": {
    react: "nibble",
    seconds: 1.4,
    props: ["apple"],
    move: munch,
    puff: { kind: "dust", at: [0.4] },
  },
  pounce: {
    react: "leap",
    seconds: 1.1,
    props: ["butterfly"],
    move: ([m], u, t) => {
      m?.position.set(0.18 * Math.sin(t * 5), 0.75 + 0.5 * u, -0.75 - 0.35 * u);
      show(m, pop(u, 0.1) * 1.5);
      if (m?.visible) m.scale.x *= 0.45 + 0.55 * Math.abs(Math.sin(t * 16));
    },
    puff: { kind: "dust", at: [0.15, 0.8] },
  },
  sniff: {
    react: "nibble",
    seconds: 1.4,
    props: ["flower"],
    move: ([m], u, t) => {
      m?.position.set(0.5, 0, -0.45);
      if (m) m.rotation.z = 0.2 * Math.sin(t * 9);
      show(m, pop(u) * 1.6);
    },
    puff: { kind: "sparkle", at: [0.45] },
  },
  "long-glide": {
    react: "slide",
    seconds: 1.3,
    props: ["hoop"],
    move: ([m], u, t) => {
      m?.position.set(0, 0.42, -1.3 + 2.5 * u);
      if (m) m.rotation.z = t * 3;
      show(m, pop(u, 0.2));
    },
    puff: { kind: "sparkle", at: [0.25, 0.5, 0.75] },
  },
  "wobble-landing": {
    react: "wobble",
    seconds: 1.4,
    props: ["stars"],
    move: dizzy,
    puff: { kind: "dust", at: [0.1] },
  },
  "belly-slide": {
    react: "slide",
    seconds: 1.4,
    props: ["waves"],
    move: ([m], u, t) => {
      m?.position.set(0, 0, 0);
      show(m, pop(u));
      m?.scale.multiply(new Vector3(1, 1 + 0.25 * Math.sin(t * 18), 1));
    },
    puff: { kind: "splash", at: [0, 0.35, 0.7] },
  },
  "shell-juggle": {
    react: "nibble",
    seconds: 1.5,
    props: ["shell", "shell", "shell"],
    move: (props, u, t) => {
      props.forEach((m, i) => {
        const a = t * 6.5 + (i / 3) * Math.PI * 2;
        m.position.set(
          Math.cos(a) * 0.42,
          1.0 + 0.32 * Math.sin(a),
          -0.3 - 0.22 * Math.sin(a),
        );
        m.rotation.y = a * 2;
        show(m, pop(u) * 1.3);
      });
    },
    puff: { kind: "bubbles", at: [0] },
  },
  zoomies: {
    react: "whirl",
    seconds: 1.1,
    props: ["gust"],
    move: ([m], u, t) => {
      // Stood on end, the wind cone is a little whirlwind.
      m?.position.set(0, 0.55, -0.4);
      m?.rotation.set(Math.PI / 2, 0, t * 14, "XYZ");
      show(m, pop(u) * 0.95);
    },
    puff: { kind: "dust", at: [0, 0.3, 0.6] },
  },
  "ear-tangle": {
    react: "wobble",
    seconds: 1.4,
    props: ["knot"],
    move: ([m], u, t) => {
      m?.position.set(0, 1.02, -0.18);
      m?.rotation.set(0, 0.5 * Math.sin(t * 11), 0.25 * Math.sin(t * 15));
      show(m, pop(u) * 1.35);
    },
  },
  "cliff-hop": {
    react: "leap",
    seconds: 1.1,
    props: ["ledge"],
    move: ([m], u) => {
      m?.position.set(0, 0.12, 0.4);
      if (m) m.rotation.x = -1.4;
      show(m, pop(u) * 1.15);
    },
    puff: { kind: "sparkle", at: [0.15, 0.5] },
  },
  "head-butt": {
    react: "bump",
    seconds: 1.3,
    props: ["chips", "stars"],
    move: ([chips, stars], u, t) => {
      const v = (u * 3) % 1;
      chips?.position.set(0, 0.3 + 0.35 * v, -0.75);
      if (chips) chips.rotation.y = t * 3;
      show(chips, u < 0.95 ? (0.8 + 1.1 * v) * (1 - v * 0.5) : 0);
      stars?.position.set(0, 0.8, -0.6);
      if (stars) stars.rotation.y = t * 7;
      show(stars, u > 0.35 ? pop((u - 0.35) / 0.65) : 0);
    },
    puff: { kind: "dust", at: [0.1, 0.45] },
  },
  "tail-swing": {
    react: "swing",
    seconds: 1.4,
    props: ["vine"],
    move: ([m], u) => {
      m?.position.set(0, 0.72, -0.15);
      if (m) m.rotation.y = 0.4 * Math.sin(u * Math.PI * 4);
      show(m, pop(u) * 1.2);
    },
    puff: { kind: "leaves", at: [0.1, 0.5] },
  },
  nap: {
    react: "doze",
    seconds: 1.5,
    props: ["zzz"],
    move: ([m], u, t) => {
      // Up the wall, facing away from it.
      m?.position.set(0.15, 1.05, -0.62 - 0.25 * u);
      m?.rotation.set(-2.1, 0, 0.12 * Math.sin(t * 5));
      show(m, pop(u) * (0.5 + 0.25 * u));
    },
  },
  "dive-bomb": {
    react: "barrel",
    seconds: 1.2,
    props: ["gust"],
    move: ([m], u, t) => {
      m?.position.set(0, 0.05, 0);
      show(m, pop(u));
      if (m) m.rotation.z = Math.sin(t * 9) * 0.5;
    },
    puff: { kind: "sparkle", at: [0.2, 0.6] },
  },
  "fish-snack": {
    react: "nibble",
    seconds: 1.4,
    props: ["fish"],
    move: ([m], u) => {
      // Leaps out of the water at the side, over and into the beak.
      const v = Math.min(1, u / 0.62);
      m?.position.set(0.85 - 0.75 * v, 1.05 * arc(v * 0.8 + 0.02), -0.6);
      m?.rotation.set(0, Math.PI / 2, 0.9 - 2.4 * v, "ZYX");
      show(m, u < 0.62 ? 1.35 : Math.max(0, 1.35 * (1 - (u - 0.62) / 0.14)));
    },
    puff: { kind: "splash", at: [0, 0.75] },
  },
  "ball-roll": {
    react: "curl",
    seconds: 1.4,
    props: [],
    move: () => {},
    puff: { kind: "dust", at: [0.12, 0.35, 0.6, 0.85] },
  },
  "leaf-stuck": {
    react: "shake",
    seconds: 1.4,
    props: ["leaf"],
    move: ([m], u, t) => {
      // Sits on the spines until the shake throws it off.
      const v = Math.max(0, (u - 0.68) / 0.32);
      m?.position.set(
        0.04 + 0.03 * Math.sin(t * 40) + 0.75 * v,
        0.66 + 0.9 * v - 0.7 * v * v,
        0.26 + 0.3 * v,
      );
      m?.rotation.set(0.35 + 4 * v, 0.5, 0.15 * Math.sin(t * 40) - 3 * v);
      show(m, pop(u, 0.12, 0.92) * 1.1);
    },
    puff: { kind: "leaves", at: [0.66], amount: 5 },
  },
  "silent-swoop": {
    react: "swoop",
    seconds: 1.4,
    props: ["feather", "feather", "feather"],
    move: (props, u, t) => {
      // Left hanging in the air behind, rocking down one after the other.
      props.forEach((m, i) => {
        const v = (u - 0.18 - 0.17 * i) / 0.46;
        const s = i % 2 ? 1 : -1;
        m.position.set(
          s * (0.36 + 0.06 * i) + 0.1 * Math.sin(t * 6 + i),
          0.75 - 0.45 * v,
          0.3 + 0.5 * v,
        );
        m.rotation.set(0.5, s * 0.7, 0.6 * Math.sin(t * 6 + i));
        show(m, pop(v, 0.2, 0.75) * 1.5);
      });
    },
    puff: { kind: "leaves", at: [0.3, 0.6], amount: 3, colour: 0xfff4dc },
  },
  "head-spin": {
    react: "owl-turn",
    seconds: 1.5,
    // Half way round it looks the race camera in the eye; that is the joke.
    props: [],
    move: () => {},
    puff: { kind: "sparkle", at: [0.5], amount: 6 },
  },
  "shell-surf": {
    react: "surf",
    seconds: 1.5,
    props: ["board", "swell"],
    move: ([board, swell], u, t) => {
      // Leans with the rider (see "surf" in animate.ts).
      const carve = Math.sin(u * Math.PI * 4);
      const k = pop(u, 0.16, 0.86);
      const lift = Math.min(1, k);
      board?.position.set(0.12 * carve * lift, 0.06 + 0.24 * lift, 0.06);
      board?.rotation.set(0.12, 0, 0.3 * carve * lift);
      show(board, k * 1.05);
      swell?.position.set(0, -0.06, 0.1);
      swell?.rotation.set(0, 0, 0.1 * carve);
      show(swell, k * 1.1);
      swell?.scale.multiply(new Vector3(1, 1 + 0.12 * Math.sin(t * 16), 1));
    },
    puff: { kind: "splash", at: [0, 0.3, 0.55, 0.8] },
  },
  "shell-hide": {
    react: "tuck",
    seconds: 1.5,
    // The empty-looking shell spinning on the spot is the joke.
    props: [],
    move: () => {},
    puff: { kind: "dust", at: [0.2, 0.42, 0.88], amount: 8 },
  },
  "mega-hop": {
    react: "mega",
    seconds: 1.4,
    props: ["pad"],
    move: ([m], u, t) => {
      // Dips under the weight, then springs and quivers.
      const dip = u < 0.24 ? u / 0.24 : 0;
      const ring = u < 0.24 ? 0 : Math.exp(-(u - 0.24) * 9) * Math.sin(t * 38);
      m?.position.set(0, 0.04 - 0.02 * dip + 0.12 * ring, 0.05);
      show(m, pop(u, 0.08, 0.6) * (1.3 + 0.1 * dip));
    },
    puff: { kind: "splash", at: [0.24, 0.8], amount: 8 },
  },
  "fly-snack": {
    react: "snap",
    seconds: 1.4,
    props: ["fly", "tongue"],
    held: true,
    move: ([fly, tongue], u, t) => {
      // Buzzes at the front right, is caught at 0.5 and reeled in by 0.62.
      const calm = 1 - Math.min(1, Math.max(0, (u - 0.28) / 0.1));
      const buzz = [
        0.52 + 0.12 * Math.sin(t * 9) * calm,
        0.78 + 0.1 * Math.sin(t * 13) * calm,
        -0.66 + 0.1 * Math.cos(t * 9) * calm,
      ] as const;
      const out = Math.min(1, Math.max(0, (u - 0.41) / 0.07));
      const back = Math.min(1, Math.max(0, (u - 0.53) / 0.1));
      const reach = out * (1 - back);
      const mouth = new Vector3(0.13, 0.43, -0.32);
      const at = new Vector3(...buzz);
      if (back > 0) at.lerp(mouth, back);
      fly?.position.copy(at);
      if (fly)
        fly.rotation.set(0, 0.8 + Math.sin(t * 9), 0.4 * Math.sin(t * 40));
      show(fly, back >= 1 ? 0 : pop(u, 0.1, 0.99) * 1.35);
      if (!tongue) return;
      tongue.position.copy(mouth);
      const way = at.sub(mouth);
      const far = back > 0 ? way.length() : way.length() * out;
      tongue.rotation.set(
        Math.asin(way.y / Math.max(0.01, way.length())),
        Math.atan2(-way.x, -way.z),
        0,
        "YXZ",
      );
      show(tongue, reach > 0.02 ? 1 : 0);
      if (tongue.visible) tongue.scale.z = far;
    },
    puff: { kind: "sparkle", at: [0.64], amount: 5 },
  },
  "tree-hug": {
    react: "hug",
    seconds: 1.5,
    props: ["trunk", "heart", "heart", "heart"],
    move: ([trunk, ...hearts], u, t) => {
      // The trunk runs up the wall; hearts float up out of the hug.
      trunk?.position.set(0, 0.1, -0.12 + 0.3 * u);
      show(trunk, pop(u, 0.12, 0.9));
      hearts.forEach((m, i) => {
        const v = (u - 0.16 - 0.17 * i) / 0.42;
        const s = i % 2 ? -1 : 1;
        m.position.set(
          s * (0.48 + 0.1 * v) + 0.05 * Math.sin(t * 8 + i),
          0.72 + 0.35 * v,
          -0.35 - 0.6 * v,
        );
        // Stood up the wall and turned to the camera behind.
        m.rotation.set(-1.95, 0, 0.25 * Math.sin(t * 8 + i));
        show(m, pop(v, 0.2, 0.7) * 0.6);
      });
    },
    puff: { kind: "leaves", at: [0.08, 0.45], amount: 6 },
  },
  "leaf-munch": {
    react: "savour",
    seconds: 1.6,
    props: ["sprig"],
    held: true,
    move: ([m], u, t) => {
      const bites = Math.min(3, Math.floor(Math.max(0, u - 0.26) / 0.17));
      m?.position.set(0.56, 0.5, -0.36);
      m?.rotation.set(-1.95, 0, -0.5 + 0.12 * Math.sin(t * 17));
      show(m, pop(u) * (1.25 - 0.27 * bites));
    },
    puff: {
      kind: "leaves",
      at: [0.26, 0.43, 0.6],
      amount: 3,
      colour: 0x7fd6a8,
    },
  },
  "echo-dash": {
    react: "echo",
    seconds: 1.4,
    props: ["ring", "ring", "ring"],
    move: (props, u) => {
      // One ring per call, growing as it runs ahead; the bat dashes after.
      props.forEach((m, i) => {
        const v = (u - 0.05 - 0.2 * i) / 0.42;
        m.position.set(0, 0.5 + 0.1 * v, -0.5 - 1.1 * v);
        show(m, v > 0 && v < 1 ? (0.35 + 1.5 * v) * Math.min(1, 5 - 5 * v) : 0);
      });
    },
    puff: { kind: "sparkle", at: [0.55, 0.75] },
  },
  "upside-down": {
    react: "hang",
    seconds: 1.6,
    props: ["perch", "zzz"],
    move: ([perch, zzz], u, t) => {
      perch?.position.set(0, 0.35, -0.41);
      if (perch) perch.rotation.y = 0.05 * Math.sin(t * 11);
      show(perch, pop(u, 0.14, 0.9) * 1.25);
      zzz?.position.set(0.42, 0.75, 0.3);
      zzz?.rotation.set(-1.95, 0, 0.12 * Math.sin(t * 5));
      show(zzz, u > 0.28 ? pop((u - 0.28) / 0.56) * 0.42 : 0);
    },
    puff: { kind: "leaves", at: [0.12], amount: 5 },
  },
  "mud-slide": {
    react: "slide",
    seconds: 1.4,
    props: ["mud"],
    move: ([m], u, t) => {
      m?.position.set(0, 0.01, 0);
      show(m, pop(u));
      m?.scale.multiply(new Vector3(1, 1 + 0.25 * Math.sin(t * 18), 1));
    },
    puff: { kind: "mud", at: [0, 0.3, 0.6] },
  },
  "truffle-hunt": {
    react: "dig",
    seconds: 1.5,
    props: ["mound", "truffle"],
    move: ([mound, truffle], u, t) => {
      // The heap grows with the digging; then the find hops out of it.
      const dug = Math.min(1, u / 0.5);
      mound?.position.set(0.46, 0, -0.62);
      show(mound, pop(u, 0.1, 0.9) * (0.6 + 0.6 * dug));
      const v = Math.min(1, Math.max(0, (u - 0.52) / 0.2));
      truffle?.position.set(0.46, 0.1 + 0.62 * v + 0.3 * arc(v), -0.62);
      truffle?.rotation.set(0, t * 4, 0.2 * Math.sin(t * 13));
      show(truffle, v > 0 ? pop((u - 0.52) / 0.48, 0.2, 0.86) * 1.2 : 0);
    },
    puff: { kind: "mud", at: [0.12, 0.3, 0.48], amount: 5 },
  },
  "giant-leap": {
    react: "bound",
    seconds: 1.3,
    props: ["print", "print", "print"],
    move: (props, u) => {
      // Left on the wall below, one after the other.
      props.forEach((m, i) => {
        const v = (u - 0.32 - 0.1 * i) / 0.55;
        m.position.set(i % 2 ? -0.3 : 0.3, 0.05, 0.35 + 0.34 * i + 0.3 * u);
        m.rotation.set(0, i % 2 ? 0.25 : -0.25, 0);
        show(m, pop(v, 0.2, 0.7) * 1.15);
      });
    },
    puff: { kind: "sparkle", at: [0.32, 0.55, 0.8] },
  },
  "yarn-ball": {
    react: "paw",
    seconds: 1.5,
    props: ["yarn"],
    held: true,
    move: ([m], u, t) => {
      // Batted from paw to paw; high enough to be seen from behind.
      const bat = Math.sin((t / 1.5) * 28);
      const x = 0.6 * bat;
      m?.position.set(x, 0.3 + 0.55 * (1 - bat * bat), -0.72);
      m?.rotation.set(0, 0.4, -x * 5);
      show(m, pop(u) * 0.95);
    },
    puff: { kind: "dust", at: [0.2, 0.6], amount: 5 },
  },
  "mighty-roar": {
    react: "roar",
    seconds: 1.5,
    props: ["roar", "roar", "roar"],
    move: (props, u) => {
      props.forEach((m, i) => {
        const v = (u - 0.3 - 0.14 * i) / 0.4;
        m.position.set(0, 0.55 + 0.12 * v, -0.55 - 1.1 * v);
        m.rotation.z = 0.35 * i;
        show(m, v > 0 && v < 1 ? (0.4 + 1.2 * v) * Math.min(1, 5 - 5 * v) : 0);
      });
    },
    puff: { kind: "sparkle", at: [0.32, 0.5, 0.7] },
  },
  "mane-check": {
    react: "preen",
    seconds: 1.6,
    props: ["mirror"],
    held: true,
    move: ([m], u, t) => {
      // Turned to the lion, so the camera behind sees the glass too.
      m?.position.set(0.6, 0.72, -0.5);
      m?.rotation.set(-0.35, 0.65, 0.09 * Math.sin(t * 9), "YXZ");
      show(m, pop(u) * 0.85);
    },
    puff: { kind: "sparkle", at: [0.35, 0.68], amount: 7 },
  },
  torpedo: {
    react: "torpedo",
    seconds: 1.3,
    props: ["gust", "waves"],
    move: ([gust, waves], u, t) => {
      gust?.position.set(0, -0.12, 0);
      show(gust, pop(u) * 0.72);
      waves?.position.set(0, 0, 0.05);
      show(waves, pop(u));
      waves?.scale.multiply(new Vector3(1, 1 + 0.3 * Math.sin(t * 22), 1));
    },
    puff: { kind: "splash", at: [0, 0.25, 0.5, 0.75] },
  },
  waddle: {
    react: "waddle",
    seconds: 1.6,
    props: ["notes", "notes"],
    move: (props, u, t) => {
      props.forEach((m, i) => {
        const s = i ? -1 : 1;
        const v = (u - 0.08 - 0.22 * i) / 0.66;
        m.position.set(
          s * 0.44 + 0.06 * Math.sin(t * 9 + i),
          0.62 + 0.4 * v,
          -0.2,
        );
        m.rotation.set(0, 0, 0.3 * Math.sin(t * 12 + i * 2));
        show(m, pop(v) * 0.72);
      });
    },
    puff: { kind: "snow", at: [0.15, 0.45, 0.75], amount: 5 },
  },
  "vine-swing": {
    react: "vine",
    seconds: 1.6,
    props: ["vine"],
    held: true,
    move: ([m], u) => {
      // Fixed high above; its loose end goes with the hand.
      const swing = Math.sin(u * Math.PI * 4);
      m?.position.set(0.2, 0.42, -1.2);
      m?.rotation.set(0, 0.16 * swing, 0);
      show(m, pop(u, 0.1, 0.9) * 0.9);
    },
    puff: { kind: "leaves", at: [0.12, 0.5, 0.8], amount: 6 },
  },
  "banana-break": {
    react: "snack",
    seconds: 1.7,
    props: ["banana", "peel"],
    move: ([banana, peel], u, t) => {
      const bites = Math.min(3, Math.floor(Math.max(0, u - 0.2) / 0.15));
      banana?.position.set(0.46, 0.55, -0.5);
      banana?.rotation.set(-0.7, 0.4, -0.35 + 0.1 * Math.sin(t * 24));
      show(banana, u < 0.68 ? pop(u, 0.12, 1) * (1.05 - 0.14 * bites) : 0);
      // Over the shoulder, turning as it goes.
      const v = (u - 0.68) / 0.32;
      peel?.position.set(0.46 - 0.2 * v, 0.6 + 0.7 * arc(v), -0.5 + 1.5 * v);
      peel?.rotation.set(v * 7, v * 5, 0);
      show(peel, pop(v, 0.1, 0.8));
    },
    puff: { kind: "sparkle", at: [0.35], amount: 5 },
  },
  "wave-hop": {
    react: "porpoise",
    seconds: 1.6,
    props: ["crest", "crest"],
    held: true,
    move: (props, u) => {
      props.forEach((m, i) => {
        // Below the critter at the top of its hop.
        const v = (u - 0.5 * i) / 0.5;
        m.position.set(0, 0.02, -0.9 + 1.8 * v);
        show(m, pop(v, 0.22, 0.78));
      });
    },
    puff: { kind: "splash", at: [0.04, 0.44, 0.54, 0.92] },
  },
  "ball-trick": {
    react: "balance",
    seconds: 1.7,
    props: ["beach-ball"],
    held: true,
    move: ([m], u, t) => {
      const drop = Math.max(0, 1 - u / 0.16);
      const sway = Math.sin(u * 22);
      m?.position.set(
        -0.1 * sway,
        1.18 + 0.7 * drop + 0.03 * Math.abs(Math.sin(u * 50)),
        -0.3,
      );
      m?.rotation.set(0.3, t * 6, 0.25);
      show(m, pop(u, 0.08, 0.9));
    },
    puff: { kind: "splash", at: [0.1, 0.5], amount: 6 },
  },
  "ink-jet": {
    react: "jet",
    seconds: 1.4,
    props: ["ink", "ink", "ink"],
    held: true,
    move: (props, u, t) => {
      props.forEach((m, i) => {
        // Left behind one by one, a little to the side of the view.
        const v = (u - 0.24 - 0.13 * i) / 0.5;
        const s = i % 2 ? 1 : -1;
        m.position.set(s * (0.16 + 0.12 * v), 0.16 + 0.1 * v, 0.4 + 0.75 * v);
        m.rotation.set(0, t * 2 * s + i, 0);
        show(m, v > 0 && v < 1 ? (0.5 + 0.8 * v) * Math.min(1, 4 - 4 * v) : 0);
      });
    },
    puff: { kind: "bubbles", at: [0.26, 0.45, 0.65] },
  },
  "eight-high-fives": {
    react: "fives",
    seconds: 1.7,
    props: ["five", "five", "five", "five", "five", "five", "five", "five"],
    held: true,
    move: (props, u) => {
      props.forEach((m, i) => {
        // Right round the clock, each up as the arm on its side slaps.
        const v = (u - 0.08 - 0.1 * i) / 0.3;
        const a = ((i + 0.5) / 8) * Math.PI * 2;
        const r = 0.68 + 0.08 * arc(v);
        m.position.set(Math.sin(a) * r, 0.42, -0.25 - Math.cos(a) * r);
        m.rotation.set(0, -a, 0);
        show(m, pop(v, 0.3, 0.7) * 1.15);
      });
    },
    puff: { kind: "sparkle", at: [0.13, 0.33, 0.53, 0.73], amount: 5 },
  },
  "sky-trot": {
    react: "trot",
    seconds: 1.6,
    props: ["cloudlet", "cloudlet", "cloudlet", "cloudlet", "cloudlet"],
    held: true,
    move: (props, u) => {
      props.forEach((m, i) => {
        // One under each step, then left behind.
        const v = (u - 0.08 - 0.15 * i) / 0.36;
        const s = i % 2 ? 1 : -1;
        m.position.set(s * 0.17, 0.2 - 0.08 * v, -0.35 + 1.15 * v);
        m.rotation.set(0, 0.5 * s, 0);
        show(m, pop(v, 0.25, 0.65) * 0.85);
      });
    },
    puff: { kind: "sparkle", at: [0.12, 0.42, 0.72], amount: 5 },
  },
  "tangled-lights": {
    react: "tangle",
    seconds: 1.8,
    props: ["lights"],
    held: true,
    move: ([m], u, t) => {
      // Round the body until the jump; then it drops and rolls away.
      const off = Math.max(0, (u - 0.74) / 0.26);
      m?.position.set(0, 0.33 - 0.26 * Math.min(1, off * 2), 0.02);
      m?.rotation.set(
        0.08 * Math.sin(t * 24),
        0.35 * Math.sin(t * 24),
        0.1 * Math.sin(t * 24 + 1),
      );
      show(m, pop(u, 0.1, 0.88) * (1 + 0.35 * off));
    },
    puff: { kind: "sparkle", at: [0.1, 0.45, 0.76] },
  },
  "egg-roll": {
    react: "eggride",
    seconds: 1.5,
    props: ["egg"],
    held: true,
    move: ([m], u, t) => {
      const sway = Math.sin(u * 17);
      m?.position.set(-0.04 * sway, 0.25, 0.04);
      // On its side, rolling ahead under quick feet.
      m?.rotation.set(-t * 9, 0, Math.PI / 2 + 0.08 * sway);
      show(m, pop(u, 0.14, 0.86));
    },
    puff: { kind: "sparkle", at: [0.1, 0.5, 0.86], amount: 6 },
  },
  "hides-an-egg": {
    react: "hide",
    seconds: 1.9,
    props: ["egg", "tuft"],
    move: ([egg, tuft], u, t) => {
      const down = Math.min(1, Math.max(0, (u - 0.12) / 0.16));
      egg?.position.set(0.42, 0.5 - 0.38 * down ** 2, -0.42);
      egg?.rotation.set(0, 0.5, -0.25);
      show(egg, pop(u, 0.1, 0.9) * 0.55);
      // Grass springs up round it, not quite high enough.
      tuft?.position.set(0.42, 0, -0.38);
      tuft?.rotation.set(0, 0.3, 0.05 * Math.sin(t * 9));
      show(tuft, pop((u - 0.28) / 0.72, 0.16, 0.88) * 1.05);
    },
    puff: { kind: "leaves", at: [0.3], amount: 6 },
  },
  "web-zip": {
    react: "zip",
    seconds: 1.4,
    props: ["web", "strand"],
    held: true,
    move: ([web, strand], u, t) => {
      // The web sits on the wall ahead and comes closer along the thread.
      const pull = Math.max(0, (u - 0.36) / 0.64);
      const z = -1.5 + 2.1 * pull ** 1.4;
      web?.position.set(0, 0.06, z);
      web?.rotation.set(0, 0.25 * Math.sin(t * 5), 0);
      show(web, pop(u - 0.14, 0.14, 0.7));
      const long = Math.max(0, -0.42 - z) * Math.min(1, (u - 0.12) / 0.1);
      strand?.position.set(0, 0.26, -0.42);
      strand?.rotation.set(-0.18, 0, 0);
      show(strand, long > 0.05 && u > 0.12 ? 1 : 0);
      if (strand?.visible) strand.scale.z = long;
    },
    puff: { kind: "sparkle", at: [0.2, 0.42, 0.7], amount: 6 },
  },
  "sock-trouble": {
    react: "sockhop",
    seconds: 1.8,
    props: ["sock"],
    held: true,
    move: ([m], u, t) => {
      // Half off the foot, then high in the air, then on the head.
      const v = Math.min(1, Math.max(0, (u - 0.48) / 0.25));
      const off = Math.max(0, (u - 0.84) / 0.16);
      const wag = u < 0.48 ? Math.sin(t * 33) : 0;
      m?.position.set(
        -0.36 * (1 - v) + 0.5 * off,
        0.22 + 0.05 * wag + 0.66 * v + 0.75 * arc(v) - 0.5 * off ** 2,
        0.42 - 0.6 * v,
      );
      // It lands with its opening down, like a hat.
      m?.rotation.set(1.2 * (1 - v) + v * Math.PI * 3, 0, 0.25 * wag - 3 * off);
      show(m, pop(u, 0.08, 0.92) * 0.85);
      if (m?.visible && u < 0.48) m.scale.y *= 1.1 + 0.25 * wag;
    },
    puff: { kind: "dust", at: [0.12, 0.3, 0.74], amount: 5 },
  },
};

export const QUIRK_IDS = Object.keys(JOKES);

export interface QuirkPlayer {
  /** Starts a joke on this critter; unknown ids do nothing. */
  play(id: string): void;
  update(dt: number): void;
  /** Size of the props; 1 is usual. */
  resize(size: number): void;
  stop(): void;
  readonly playing: boolean;
}

/** Plays jokes on one critter; its props are made when first needed. */
export function createQuirkPlayer(
  model: CritterModel,
  effects: Effects | null,
): QuirkPlayer {
  const group = new Group();
  model.stage.add(group);
  let joke: Joke | null = null;
  let props: Mesh[] = [];
  let t = 0;
  let puffs = 0;
  const spot = new Vector3();
  const stop = () => {
    joke = null;
    props = [];
    group.clear();
  };
  return {
    get playing() {
      return joke !== null;
    },
    stop,
    resize: (size) => group.scale.setScalar(size),
    play(id) {
      const next = JOKES[id];
      if (!next) return;
      stop();
      joke = next;
      t = 0;
      puffs = 0;
      props = next.props.map((name) => {
        const m = new Mesh(jokeShape(name), TOY);
        m.castShadow = true;
        m.visible = false;
        group.add(m);
        return m;
      });
      model.react(next.react, MOVE_SIZE);
    },
    update(dt) {
      if (!joke) return;
      t += dt;
      const u = t / joke.seconds;
      if (u >= 1) {
        stop();
        return;
      }
      const due = joke.puff?.at[puffs];
      if (joke.puff && due !== undefined && u >= due) {
        puffs++;
        spot.set(0, 0.2, -0.3);
        model.stage.localToWorld(spot);
        effects?.burst(
          joke.puff.kind,
          spot,
          joke.puff.amount,
          joke.puff.colour,
        );
      }
      joke.move(props, u, t);
      if (!joke.held)
        for (const m of props)
          if (Math.abs(m.position.x) > 0.25) m.position.x *= PROP_REACH;
    },
  };
}
