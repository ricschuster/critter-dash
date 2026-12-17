# 01 Reference game notes

Status: research, 2026-12-14. What we learned about how the reference genre
game (Pocket Champs) works, from web research and from the owner's own account
on their phone (two sessions: races, the training mini-game, menus, events,
collection and shop). It records mechanics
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
- Power is simply the sum of the four stats. Matchmaking fills a pool of
  rivals with power close to the player's before the race starts.
- Tracks are hand-made, numbered layouts. The preview draws each track as a
  tiny side view: flat runs, tall climbing walls, pools, and gaps to fly over,
  with start and finish flags. Some races are around 300 m.
- Special rules: some races add a modifier, for example a speed bonus for one
  gadget category, or a restriction such as a minimum gadget level. The
  modifier is shown before gadget choice, so it shapes the choice.
- The equipped gadget is visible on the champ (riding a balloon, paddling a
  kayak), not only as an icon.
- Abilities: eight permanent passives, a "head start" (race start) and a
  "final dash" (race end) for each terrain, each a speed boost on that stretch
  (about +25% at level 1, rising a few percent a level). They unlock and level
  up through the Hall of Fame (see Collection).

### Race camera

Seen 2026-12-16 in one recorded race on the owner's phone (portrait, a 210 m
beach track of sand, pools, low step-up walls and a short climb). Behaviour
only; the recording stays out of the repo.

- **Timeline:** about 1.5 s fly-over, about 2 s countdown, about 17 s race,
  then a hard cut to the podium and results. The whole race, tap to results,
  is about 21 s.
- **Fly-over:** starts high above the far end, looking back along the whole
  track (it reads as a floating island), and swoops down and in to just
  behind and above the start line.
- **Countdown:** a fixed shot from behind and above the start line, all six
  racers in a row facing away up the track. "3", "2", "1", "Go!" are big
  outlined numbers in the middle, about 0.5 s each, fast.
- **At Go:** the camera moves quickly (well under a second) from the start
  shot to the race camera on your champ.
- **Race camera:** high and steep, looking down at about 50 to 60 degrees,
  and close: your champ is large, about a fifth of the screen width, a little
  above the middle of the screen. It is yawed well off the track's line (about
  30 to 45 degrees), so the track runs diagonally up the screen and walls and
  pool edges show as diagonal bands; the yaw drifts gently from section to
  section. Only your champ and the racers near it are in view; rivals further
  away are often off screen. No other cut during the race.
- **Walls and climbs:** the steep view sees over every wall; a climb reads as
  a step seen from above, and the camera never gets close to the wall face.
- **Water:** the steep view shows the pool as a big flat area with your champ
  in it; the far shore or the next section is always at the top of the frame.
- **Gadget use:** no cut. The effect plays on the champ (a burst, a trail),
  and a bar with the uses count and boost pips floats above it.
- **Your champ:** a "Your Champ" label with a down arrow floats above it all
  race.
- **HUD:** big place ("4th", "2nd") top left beside a small gadget card with
  its uses; a camera button top right (likely a camera mode switch, not
  tried); a chat bubble bottom right.
- **Finish:** no special finish camera; the race camera stays on your champ
  over the line and the frame shows the finish structure, then a hard cut to
  results.
- **Second race (same track):** confirmed the timeline and the 0.5 s per
  number countdown. The race camera also zooms by section: higher and further
  out (your champ small, the next sections in view) on runs and wall tops,
  closer in on water. On a climb it sits behind and to the side, above the
  face, so the face is a lit band with the climbers on it.
- **Camera button:** one tap swings the camera (about 1 s, smooth) to a lower
  view straight behind your champ, looking along the track. In that view your
  champ was often low in the frame or hidden in the water, and the next
  section filled the frame as a flat band. Whether the choice is remembered
  between races was not checked.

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

## Collection

- Three collections: gadgets, skins ("shapes") and emotes ("mojis"). Many
  gadgets stay locked until a higher league; each league adds a batch to the
  chest pool.
- Collection awards: every item found and every gadget upgrade gives collection
  tokens, which fill a track of cosmetic rewards (icons, skins, emotes).
- Hall of Fame (unlocks early on the trophy road): items with a hall badge
  belong to themed picture frames (for example training, exploring, holiday).
  Each frame is a scene that fills in as you collect its items; a finished
  frame unlocks or upgrades an ability, or gives a chest. So collecting
  cosmetics feeds back into race strength.

## Training

- Passive training: up to four stat bags queue on the home screen, each on a
  real-time timer (hours). A bag is named for one stat and holds currency plus
  stat tokens and "training packs" of four rarities, drawn in several published
  draws with odds. Some bags offer a choice of two stat rewards at the end.
- A fresh bag slot fills by playing races ("play 2 games to win a bag").
- Training Playground, a daily mini-game: the player picks today's stat, then
  steers the champ in a short endless-runner style course (about 25 s) by
  dragging left and right. The course mixes land, water and a gliding slide,
  with stars to collect, posts to dodge, and pickups (magnet, x2, +10). Stars
  add up across runs toward a daily milestone bar, and each milestone gives a
  stat token. It costs a regenerating ticket (two a day or so).
- The home scene shows the champ doing the stat it is training (sitting in a
  pool while swim training runs).

## Modes and events

- Trophy road: the main ladder of numbered races. Milestones on the road give
  chests, skins, and unlock new event types.
- Tournament: a timed league table (a few days) of about 50 players. Crowns
  from trophy road races rank you; the top part promotes to the next division;
  chests by rank.
- Daily race: one free entry a day with a special rule; the reward is a chest
  that ends with a pick-one stat reward.
- Challenges: a fortune wheel spin after each win; level challenges, a short
  path of six races with gadget restrictions and a reward per step.
- Adventures: rotating time-limited events, for example a 20-race marathon
  path, a gadget-themed climb, and "modifier" weeks that change how gadgets
  work. Each shows its reward list up front.
- Squad training: a team of up to four friends fills a shared goal by opening
  training bags, unlocking milestone rewards together.
- Friends leaderboard and invites; emotes ("mojis") collected and used in races.

## Progression and economy

- One champ with cosmetic skins ("shapes") unlocked along a trophy road. Skins
  do not change stats, so there are no species with different strengths.
- Four stats (run, swim, climb, fly) sum to a power score.
- Training is mostly passive (see Training); gems skip bag timers.
- Several currencies: coins, gems, race tickets, playground tickets, event
  currencies (a seasonal shop for skins and emotes), and wild cards.
- Missions: daily and seasonal tasks on a season track, partly locked behind a
  paid VIP pass.
- Collection counts are large (dozens of gadgets, over a hundred skins).
- Trophies go up or down by place, on an even scale: the top three gain a
  falling amount, fourth to sixth lose a growing amount. Even a loss gives a
  crown for the tournament and counts toward the next training bag.
- Losing is mild but real: the trophy road decides which track you race, so
  dropping below a threshold sends you back to the previous track. Chests
  already claimed are kept. The game then showed a "power offer" for money.
- Trophy road races are free; only event races cost tickets. A gadget must be
  equipped to race at all.
- League tiers on the trophy road (Wood up to Champion, each shown as "top N%
  of players") multiply coin and card rewards and unlock new gadgets. Features
  switch on along the road: tournament, fortune wheel, daily race, hall of
  fame, daily streaks, weekly themes, and island cups near the top.
- In our test loss the champ with the highest power came fourth: a gadget that
  missed the track's terrain lost to rivals with about 5 to 9% less power and
  a matching gadget. Even an off-terrain gadget fired on short sections (a
  balloon on a step up), so tracks have small mixed bits the preview hides.
- Each race opens with a short fly-over of the 3D track before the countdown.
- Monetisation: real-money bundles, offer pop-ups on opening and on returning
  to the home screen, ads between races, daily deals, paid VIP pass, seasonal
  currency and limited-time sales with fake "was" prices.

## What we take, change or avoid

- **Take:** track preview before choosing; one gadget slot; uses, boost and
  distance as the gadget's numbers; charging as a variant; results screen that
  shows stats and gadgets; small reward even for a loss; power as the sum of
  stats; side-view track preview with pools, walls and gaps; per-race special
  rules shown before gadget choice; gadget visible on the critter; a steerable
  short training run with pickups and a daily milestone bar; a pick-one stat
  reward; a co-op team goal (fits family play); short themed event paths with
  rewards shown up front.
- **Change:** real animal species with quirks instead of one champ with skins;
  hands-on training mini-games instead of timers, one per stat, not one runner
  for all; rivals are computer critters; leagues and the tournament become
  offline cups against computer critters; head start and final dash ideas fold
  into species quirks; a picture-frame album that fills in as you collect is
  a nice, kid-friendly way to show collection progress, but ours should give
  fun, not race strength.
- **Design against:** one best gadget per track type. Varied track mixes and
  trade-offs (uses vs boost, charging) should keep several gadgets viable.
- **Avoid:** timers, gems to skip, real money, ads, offer pop-ups, limited-time
  pressure, tickets that ration play, VIP-locked rewards, many currencies, and
  huge collections that can never be finished (see the brief's non-goals).
