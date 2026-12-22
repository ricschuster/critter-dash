import { TERRAINS } from "../src/core/critters";
import { CUPS, type Cup } from "../src/core/cups";
import {
  balance,
  familyRate,
  gadgetBestShare,
  gadgetWeight,
  headToHead,
  leaningSwing,
  type MedalRate,
  relayRate,
  trailRate,
  wildRate,
} from "../src/core/harness";
import { SIM_CONFIG, type SimConfig } from "../src/core/simulation";
import { TRACKS } from "../src/core/tracks";

// TUNE_RACES=10000 for the fine run; the default stays under 25 s.
const RACES = Number(process.env.TUNE_RACES ?? 1200);
const SEED = 1;
const pct = (x: number) => (x * 100).toFixed(1).padStart(5);

function avgWin(config: SimConfig, cut: number): number {
  let sum = 0;
  for (const t of TRACKS) sum += headToHead(config, t, cut, RACES, SEED);
  return sum / TRACKS.length;
}

const rows: { label: string; config: SimConfig }[] = [
  { label: "current", config: SIM_CONFIG },
];
for (const wobble of [0.06, 0.1, 0.15, 0.2]) {
  for (const statOffset of [0.5, 1.0, 1.5]) {
    rows.push({
      label: "sweep",
      config: {
        ...SIM_CONFIG,
        wobble,
        statOffset,
        statDivisor: 0.6 + statOffset,
      },
    });
  }
}

const start = Date.now();
console.log(
  `Luck sweep: ${RACES} races per setting per track, ${TRACKS.length} tracks`,
);
console.log("  row      wobble offset divisor  win@-5%(30)  win@-15%(5)");
for (const { label, config } of rows) {
  const w5 = avgWin(config, 0.05);
  const w15 = avgWin(config, 0.15);
  const hit = Math.abs(w5 - 0.3) <= 0.03 && Math.abs(w15 - 0.05) <= 0.03;
  console.log(
    `${hit ? "*" : " "} ${label.padEnd(8)} ${config.wobble.toFixed(2).padStart(6)} ${config.statOffset.toFixed(1).padStart(6)} ${config.statDivisor.toFixed(1).padStart(7)} ${pct(w5).padStart(11)} ${pct(w15).padStart(13)}`,
  );
}

console.log("\nGadget weight, current config (floaties vs 10% more power)");
console.log("  track            floaties s  power s  ratio");
for (const t of TRACKS) {
  const g = gadgetWeight(SIM_CONFIG, t, RACES, SEED);
  console.log(
    `  ${t.name.padEnd(16)} ${g.floatiesSaved.toFixed(2).padStart(10)} ${g.powerGain.toFixed(2).padStart(8)} ${g.ratio.toFixed(2).padStart(6)}`,
  );
}

const swing = leaningSwing(SIM_CONFIG, "run");
console.log(
  `\nLeaning swing on Sprint Field (run): weak/strong time ratio ${swing.timeRatio.toFixed(3)}, same loss as a ${(swing.equivalentPowerCut * 100).toFixed(1)}% power cut`,
);
const pctOr = (x: number | null) => (x === null ? "    -" : pct(x));
console.log(
  `\nBalance targets, ${RACES} races per starter species (targets: new 45-65, 75% 50-65, 100% 75+, entry 70+)`,
);
console.log("  cup          new top3  75% wins 100% wins entry top3");
CUPS.forEach((cup, i) => {
  const b = balance(i, RACES, SEED);
  console.log(
    `  ${cup.name.padEnd(14)} ${pctOr(b.newTop3).padStart(6)} ${pct(b.finalAt75).padStart(9)} ${pct(b.finalAt100).padStart(9)} ${pctOr(b.entryTop3).padStart(10)}`,
  );
});

console.log(
  "\nShare of the 30 cup tracks on which each gadget is best in its tier",
);
for (const tier of ["sprout", "splash", "sparkle", "sunburst"] as const) {
  const list = Object.entries(gadgetBestShare(tier))
    .map(([id, share]) => `${id} ${(share * 100).toFixed(0)}%`)
    .join(", ");
  console.log(`  ${tier.padEnd(9)} ${list}`);
}
// The race modes plan every race anew, so they use fewer races.
const MODE_RACES = Math.round(RACES / 3);
const cupName = (i: number) => (CUPS[i] as Cup).name.padEnd(14);
const medals = (r: MedalRate, gold: number[], medal: number) => {
  const [low, high] = gold as [number, number];
  const hit = r.gold >= low && r.gold <= high && r.medal >= medal;
  return `${pct(r.gold)} ${pct(r.medal)}${hit ? " " : "!"}`;
};

console.log(
  `\nWild Race, top 3 by streak, all skills at 60% (targets: streak 0 75-90, streak 6 35-60; ! misses)`,
);
console.log("  cup            streak 0 streak 3 streak 6");
CUPS.forEach((_, i) => {
  const at = (streak: number) =>
    wildRate(i, streak, 0.6, MODE_RACES, SEED).medal;
  const [a, b, c] = [at(0), at(3), at(6)] as const;
  const hit = a >= 0.75 && a <= 0.9 && c >= 0.35 && c <= 0.6;
  console.log(
    `  ${cupName(i)} ${pct(a).padStart(8)} ${pct(b).padStart(8)} ${pct(c).padStart(8)} ${hit ? "" : "!"}`,
  );
});

console.log(
  "\nSkill Trails, gold and medal, trail skill 75%, rest 50% (targets: gold 35-55, medal 80+)",
);
console.log(`  race           ${TERRAINS.map((t) => t.padEnd(13)).join("")}`);
CUPS.forEach((_, step) => {
  const cells = TERRAINS.map((t) =>
    medals(trailRate(t, step, MODE_RACES, SEED), [0.35, 0.55], 0.8),
  );
  console.log(`  ${cupName(step)} ${cells.join(" ")}`);
});

console.log(
  "\nRelay, gold and medal, leg skills 60% (targets: gold 30-50, medal 75+)",
);
for (let step = 0; step < CUPS.length - 1; step++) {
  const r = relayRate(step, RACES, SEED);
  console.log(
    `  ${cupName(step + 1)} ${medals(r, [0.3, 0.5], 0.75)} ${Object.values(r.team).join(", ")}`,
  );
}

console.log(
  "\nFamily Race, a new player against one with 75% skills in a later cup",
);
console.log("  older in       fair: new first, family wins   as is: the same");
for (const cup of [1, 3, 5]) {
  const cells = [true, false].map((fair) => {
    const r = familyRate(cup, fair, Math.round(MODE_RACES / 4), SEED);
    return `${pct(r.newerFirst)} ${pct(r.familyWins)}`;
  });
  console.log(`  ${cupName(cup)} ${cells.join("     ")}`);
}
console.log(`(${((Date.now() - start) / 1000).toFixed(1)} s)`);
