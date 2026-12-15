# 01 Reference game notes

Status: research, 2026-12-14. What we learned about how the reference genre
game (Pocket Champs) works, from web research and from the owner's own account
on their phone (one race, menus, collection and shop). It records mechanics
only, in general terms, as input to the core design note. Names, items, art and
numbers are theirs and must not be copied (see the brief and ADR 0002).

## Race

- Fully automatic and short: about 15 seconds of 3D action for a 210 m track.
- Six racers. The rivals are other players' champs, matched by power and shown
  by name; probably recorded runs, not live races.
- Before the race a track strip shows the terrain mix as coloured tiles, with
  the length. Terrain is known when choosing a gadget.
- During the race: live place (1st, 2nd...), a gadget icon with a uses counter,
  and a speed trail when the gadget fires.
- Results: podium, then every racer's four stats, gadget, gadget level and
  boost. A racer with lower total stats won with a stronger gadget, so gadgets
  can outweigh a small stat gap.
- In the race we watched, the top three all used the same gadget: a "best
  gadget per track type" tends to emerge.

## Gadgets

- One gadget slot per race. A recommended row suggests gadgets for the track,
  including ones the player does not own yet, to tease collecting.
- Effect fields: speed boost %, number of uses, distance per use, and on some
  gadgets a charging distance that must be covered (on given terrains) before
  the gadget unlocks.
- Some gadgets cover two terrains. Higher rarity ones tend to have fewer uses
  but bigger, longer boosts.
- Gadgets have a theme category (for example sport, magical, food). Some effects
  build on their category across uses.
- Rarity is shown by card colour: four or so tiers (teal, blue, purple, gold),
  plus tournament-only and limited special gadgets.
- Upgrades need duplicate cards of the gadget plus coins. Each level adds a few
  percent; some levels give a bigger jump or shorter charging. "Wild cards"
  stand in for any gadget's cards.
- The collection is a grid of cards, owned and not found, with levels and card
  progress shown on each.

## Progression and economy

- One champ with cosmetic skins ("shapes") unlocked along a trophy road. Skins
  do not change stats, so there are no species with different strengths.
- Four stats (run, swim, climb, fly) sum to a power score.
- Training is passive: bags on real-time timers (hours), which gems can skip.
- Trophies go up or down by place (top three gain, fourth and below lose); even
  a loss gives a small reward and progress toward a mystery bag.
- Monetisation: real-money bundles, offer pop-ups on opening, ads between races,
  daily deals, seasonal currency and limited-time sales.

## What we take, change or avoid

- **Take:** track preview before choosing; one gadget slot; uses, boost and
  distance as the gadget's numbers; charging as a variant; results screen that
  shows stats and gadgets; small reward even for a loss.
- **Change:** real animal species with quirks instead of one champ with skins;
  hands-on training mini-games instead of timers; rivals are computer critters.
- **Design against:** one best gadget per track type. Varied track mixes and
  trade-offs (uses vs boost, charging) should keep several gadgets viable.
- **Avoid:** timers, gems to skip, real money, ads, offer pop-ups, limited-time
  pressure (see the brief's non-goals).
