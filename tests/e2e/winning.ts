/** Races that a test needs to win: even the best critter may lose one. */
import type { Page } from "@playwright/test";
import { firstChoice, gadgetCards } from "../../src/app/gadgetChoice";
import { PLAYER_LANE } from "../../src/core/cups";
import { gadgetAtLevel } from "../../src/core/gadgets";
import { planRace, type RaceRef, raceInput } from "../../src/core/modes";
import type { Profile } from "../../src/core/profile";
import { racerFor, simulateRace } from "../../src/core/simulation";

/** "Go!" on the setup screen, with a seed with which this player wins. */
export async function goAndWin(page: Page, p: Profile, ref: RaceRef) {
  const id = firstChoice(p, gadgetCards(p, planRace(p, ref)));
  const gadget = gadgetAtLevel(id, p.gadgets[id] ?? 1);
  const wins = (seed: number) =>
    racerFor(simulateRace(raceInput(p, ref, gadget, seed)), PLAYER_LANE)
      .place === 1;
  let seed = 0;
  while (!wins(seed)) seed++;
  await page.evaluate((n) => {
    const { random } = Math;
    // See randomSeed in src/view/raceOptions.ts.
    Math.random = () => (n + 0.5) / 1_000_000;
    [...document.querySelectorAll("button")]
      .find((b) => b.textContent?.endsWith("Go!"))
      ?.click();
    Math.random = random;
  }, seed);
}
