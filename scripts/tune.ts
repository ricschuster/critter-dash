import { CUPS } from "../src/core/cups";
import {
  balance,
  gadgetBestShare,
  gadgetWeight,
  headToHead,
  leaningSwing,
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
console.log(`(${((Date.now() - start) / 1000).toFixed(1)} s)`);
