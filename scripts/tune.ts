import { TERRAINS } from "../src/core/critters";
import { CUPS, type Cup } from "../src/core/cups";
import {
  balance,
  closeness,
  familyOdds,
  familyRate,
  finalPerfect,
  finalWins,
  gadgetBestShare,
  gadgetWeight,
  headToHead,
  leaningSwing,
  type MedalRate,
  relayRate,
  starRate,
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
  `\nBalance targets, ${RACES} races per starter species (targets: new 45-65, 75% with two dashes 50-65, 100% 75+, entry 70+)`,
);
console.log("  cup          new top3  75% wins 100% wins entry top3");
CUPS.forEach((cup, i) => {
  const b = balance(i, RACES, SEED);
  console.log(
    `  ${cup.name.padEnd(14)} ${pctOr(b.newTop3).padStart(6)} ${pct(b.finalAt75).padStart(9)} ${pct(b.finalAt100).padStart(9)} ${pctOr(b.entryTop3).padStart(10)}`,
  );
});

console.log(
  "\nCup finals by cheer dashes (targets at 75%: 2 dashes 50-65, none 42 or more, perfect 71 at most; ! misses)",
);
console.log(
  "  cup            75%: 0 / 2 / 3 dashes / 3 with sparks, perfect (dashes a race)      100%: the same",
);
CUPS.forEach((cup, i) => {
  const [a, b, c, d] = finalWins(i, 0.75, RACES, SEED);
  // More races than the rest: one cup is within a point of the bound.
  const best = finalPerfect(i, 0.75, RACES, SEED);
  const full = finalWins(i, 1, RACES, SEED);
  const hit =
    b >= 0.5 &&
    b <= 0.65 &&
    a >= 0.42 &&
    best.wins <= 0.71 &&
    Math.min(...full) >= 0.75;
  console.log(
    `  ${cup.name.padEnd(14)} ${pct(a)} ${pct(b)} ${pct(c)} ${pct(d)}  ${pct(best.wins)} (${best.dashes.toFixed(1)})        ${full.map(pct).join(" ")} ${hit ? "" : "!"}`,
  );
});

console.log(
  "\nCloseness at 75%, no dashes: 1st to 2nd at the finish, and time with a rival within 12 m",
);
console.log("  cup            race  gap s   near  leading chasing");
CUPS.forEach((cup, i) => {
  cup.races.forEach((_, r) => {
    const c = closeness(i, r, 0.75, Math.round(RACES / 12), SEED);
    console.log(
      `  ${cup.name.padEnd(14)} ${r + 1}    ${c.topGap.toFixed(2).padStart(5)}  ${pct(c.near)}  ${pct(c.nearLeading)}  ${pct(c.nearChasing)}`,
    );
  });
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
  "\nAll modes below with two cheer dashes.\nWild Race, top 3 by streak (targets: balanced 60% 75-90 at streak 0 and 35-60 at 6;",
);
console.log(
  "  specialist, best of 8 rolls, within 10 of balanced; all 100% at most 85 at 6; ! misses)",
);
console.log(
  `  ${"cup".padEnd(14)} balanced 0/3/6      specialist 0/6   all 100% 0/6`,
);
CUPS.forEach((_, i) => {
  const at = (share: number | "specialist", streak: number) =>
    wildRate(i, streak, share, MODE_RACES, SEED).medal;
  const [a, b, c] = [at(0.6, 0), at(0.6, 3), at(0.6, 6)] as const;
  const [d, e] = [at("specialist", 0), at("specialist", 6)] as const;
  const [f, g] = [at(1, 0), at(1, 6)] as const;
  const hit =
    a >= 0.75 &&
    a <= 0.9 &&
    c >= 0.35 &&
    c <= 0.6 &&
    Math.abs(d - a) <= 0.1 &&
    Math.abs(e - c) <= 0.1 &&
    g <= 0.85;
  console.log(
    `  ${cupName(i)} ${pct(a)} ${pct(b)} ${pct(c)}    ${pct(d)} ${pct(e)}    ${pct(f)} ${pct(g)} ${hit ? "" : "!"}`,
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
  "\nStar Cups (targets: final, all skills 100, wins 45-60 at gadget level 6 and 60-75 at 10;",
);
console.log(
  "  top 3 in races 1 to 4 with skills 80 and gadget level 3; ! misses)",
);
console.log("  cup              level 6 level 10   top 3 in races 1 to 4");
CUPS.forEach((_, i) => {
  const six = starRate(i, 4, 100, 6, 1, RACES, SEED);
  const ten = starRate(i, 4, 100, 10, 1, RACES, SEED);
  const hit = six >= 0.45 && six <= 0.6 && ten >= 0.6 && ten <= 0.75;
  const way = [0, 1, 2, 3].map((r) =>
    pct(starRate(i, r, 80, 3, 3, MODE_RACES, SEED)),
  );
  console.log(
    `  ${cupName(i)} ${pct(six)}   ${pct(ten)} ${hit ? " " : "!"}     ${way.join(" ")}`,
  );
});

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

console.log(
  "\nA fair Family Race of equals: how often each is the best of the family",
);
for (const n of [2, 4, 6]) {
  const odds = (dashes: (i: number) => number) =>
    familyOdds(
      Array.from({ length: n }, (_, i) => dashes(i)),
      RACES,
      SEED,
    )
      .map(pct)
      .join(" ");
  console.log(`  ${n} players, all cheer        ${odds(() => 3)}`);
  console.log(`  ${n} players, only one cheers  ${odds((i) => (i ? 0 : 3))}`);
  console.log(`  ${n} players, one does not     ${odds((i) => (i ? 3 : 0))}`);
}
console.log(`(${((Date.now() - start) / 1000).toFixed(1)} s)`);
