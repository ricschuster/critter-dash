# 00 Project Brief

Status: draft, from the owner's answers on 2026-12-14. The core design note
will turn the loop, stats and content into numbers and lists.

## What this is

Critter Dash is a family racing game about cute real animals. The player trains
a critter through short mini-games, then watches it race against computer
critters on tracks that mix running, swimming, flying and climbing.

It is a hobby game for the owner and their kids, not a commercial or live
online game. The goal is a game a parent and kids of different ages can enjoy
together: easy to pick up, funny to watch, with something to collect and
improve.

It uses the same genre and core loop as Pocket Champs, but its name, critters,
art, tracks, audio and text are our own. Nothing is copied from it.

## Who it is for

- The owner and their kids, of mixed ages. The youngest player must be able to
  play without reading; older players get more depth through stats, builds and
  harder cups.
- Release intent: a free hobby game shared with family and friends. No ads, no
  in-app purchases, no accounts. Licence: ADR 0002.
- Team: solo developer, about 5 to 10 hours per week.

## The core idea (one screen)

Pick a critter. Train it in four skills, **running, swimming, flying and
climbing**, by playing a short tap or swipe mini-game for each; the better you
play, the more the stat grows. Enter a race. The race plays itself: you watch
and cheer while a funny announcer calls the action and your critter's species
quirk sometimes shows up (a goat scales a cliff others go around, an otter stops
for a nap). Track sections favour different skills, so the race result follows
from how you trained. Win to climb the cups and leagues, unlock new critters,
and earn hats, colours and gadgets. Your critters live in a small home habitat
you can decorate between races.

## Scope layers

All layers share one core: critters with four stats, track sections that test
those stats, and a race simulation that turns stats into a result.

1. **Core loop.** Train with mini-games, race against computer critters, earn
   rewards. One cup.
2. **Progression.** Cups and leagues with harder rivals, more critters to
   collect, gadgets and cosmetics.
3. **Home and personality.** Home habitat to decorate, richer animal quirks and
   commentary.
4. **Later, maybe.** Track builder for kids to make their own tracks. Family
   rivalry, where family members' critters race each other on one device.

## MVP scope

The smallest version that proves the loop is fun:

1. Runs in a web browser on phone and desktop.
2. Two or three critter species, each with a quirk.
3. Four training mini-games, one per skill.
4. One cup of a few races against computer critters on tracks mixing the four
   terrains.
5. A watch-only race with simple commentary.
6. Progress saved on the device.

See `docs/design/03_milestones.md` once it exists for the phased plan.

## Explicit non-goals (for now)

- **No online play.** No live PvP, accounts or servers. Races are against
  computer critters. This keeps the build small and avoids moderation and
  cheating.
- **No monetisation.** No ads, shop with real money, or in-app purchases.
- **No play limits.** No energy bars, timers or daily-login hooks; play as long
  as you like.
- **No steering during races.** The race is watched, not played; the skill is in
  training and preparation.
- **No app store release yet.** Web first; an Android wrapper can come later.
- **No track builder in the MVP.** Wanted, but later.

## Design principles

1. **Watching is the fun part.** Races are hands-off, so they must be funny and
   readable: clear who is ahead, why, and silly moments along the way.
2. **Training is where you play.** Mini-games are the hands-on part and must
   feel good on a phone in short bursts.
3. **Stats explain results.** After a race the player can see which stat held
   their critter back, so the next training choice is obvious.
4. **Real stakes, kind tone.** Losing costs something, so wins feel earned, but
   nothing is lost for good and the game never mocks the player.
5. **Icon-first.** Icons and short words first, so non-readers can play; detail
   for older players sits one tap deeper.
6. **Session of any length.** One train-and-race loop fits in a few minutes, and
   a cup run can fill a longer sit-down.
7. **Original throughout.** All names, critters, art, tracks, audio and text are
   our own.

## Open questions

- **Look.** 2D side view, simple 3D or top-down. To be settled with a few
  mockups before the engine ADR.
- **Engine and stack.** ADR 0003; must have a licence that allows our
  non-commercial terms.
- **What losing costs.** Real stakes were chosen, but the youngest player must
  not be put off. Options include losing the prize, dropping a league place, or
  separate difficulty per player. To settle in the core design note.
- **Family rivalry.** Several players with their own critters on one device,
  racing each other. Maybe later.
- **Name check.** "Critter Dash" not yet checked against trademarks or store
  listings; low priority for a hobby release.
