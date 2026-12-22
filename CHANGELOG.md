# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.9.0-beta.3] - 2026-12-22

### Added

- Music: a Critter Dash theme, a piece for each of the six worlds that lifts for the last
  stretch, pieces for training, the race menus, the shop, the results and the ending, and
  short fanfares.
- A full set of sound effects, among them buttons, steps, paddling, flapping and climbing,
  and a tiny tune for each critter.
- Music and sounds have a switch each in the settings.

### Changed

- All earlier sounds are replaced by ones made from recorded instruments and objects.

## [0.9.0-beta.2] - 2026-12-22

### Added

- A load screen at the start, with our fox running above a progress bar.
- An Android app for phones and tablets, installed over a cable.

## [0.9.0-beta.1] - 2026-12-22

### Added

- Race hub with four new modes beside the cups: Wild Race (a new track every
  time, with streaks), Skill Trails (24 medal races), Relay (four friends, one
  terrain each) and Family Race (two to six players on one device).
- Two new friends to win: Hazel the hedgehog and Otto the barn owl.
- Critters can be named and renamed.
- Installs to the home screen and plays offline; new versions are offered, never
  forced.
- Settings: sound, calm effects, save copy to and from a file, about.
- Friendly pages for errors and for devices without 3D.
- A GitHub Pages workflow, started by hand.
- Playable prototype: eight species with quirks, 14 gadgets with levels, six
  themed cups with 30 tracks and named rivals, four training mini-games,
  coins, surprise boxes, shop, cosmetics, home habitat, player profiles and
  saving on the device.
- New art for critters, worlds, gadgets and screens, all procedural.
- CI: `changes` job so docs-only PRs skip stack jobs, a single required
  `checks` job, a commented cache example, and an opt-in `warm-cache.yml`.
- Hints in `CLAUDE.md`, `CONTRIBUTING.md`, `.gitignore` and the handoff
  template.
- Initial project harness: issue and PR templates, contribution and security
  policies, docs structure (design, decisions, handoffs), and Claude Code
  working rules.

### Changed

- Your critter races one lane further right, and the camera keeps all six
  racers in the picture side by side.
- A new player picks one of the three starters, and the name typed is the
  critter's too. In old saves the critter takes the player's name once.
- `ci.yml` runs on pull requests only; `bootstrap-repo-settings.sh` gates on
  `checks` by default.
