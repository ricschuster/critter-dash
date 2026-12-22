# 09 Sound and music

Status: open. This note collects what is there and what to settle. Nothing in it is
decided yet except the owner's request. Design first (#70), then music (#71) and
sound effects (#72).

Owner's request (2026-12-22): develop sound and music. A beta version of a game
should not be missing them.

## What is there

- **No music at all.**
- **About a dozen short effects made in code** with Web Audio (`src/view/sound.ts`),
  no sound files: countdown beeps, splash, whoosh, cheer, two quirk sounds, relay
  swap, acorn, golden acorn, magnet, bump, stars.
- They play in races (for your critter only, so that six racers do not stack), in
  training, and in the shop, boxes, gadget upgrades and the ending.
- **Silent:** buttons, moving between screens, the home meadow, the load screen,
  footsteps, flying, climbing, and the critters themselves.
- One switch for all sound, in the settings and as a button in races and training.
- Sounds stop when the game goes to the background.
- Nobody has reviewed how any of it sounds.

## Limits that already hold

- All audio is our own or has a licence that ADR 0002 allows. Nothing is copied from
  Pocket Champs or any other game.
- No voices (`02_core_design.md`).
- Works offline and in the Android app. Files add to the download, which every new web
  version fetches again (ADR 0004).
- Browsers and web views allow sound only after the first tap, so the load screen
  cannot count on music.

## To settle with the owner

1. **Mood:** what should the game sound like? For example playful and acoustic,
   bouncy arcade, or calm nature sounds.
2. **How it is made:** in code as now, from files with a free licence, made with a
   tool by us, or a mix. Needs an ADR.
3. **Where music plays:** menus, home, training, races, results. One theme for all
   races, or one for each cup's world?
4. **Races:** should the music react, for example to the last stretch or the lead?
5. **Critter voices:** small animal sounds for each species, or none?
6. **Settings:** one switch, or music and effects apart? What is on at the first
   start?
7. **Existing effects:** which stay, after the owner has listened to them?
