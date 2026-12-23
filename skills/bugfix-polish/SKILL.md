---
name: bugfix-polish
description: Fix known bugs and polish the game before worldwide eyes land on it.
---

# Bugfix & polish pass

## Why it matters
Known bugs become one-star reviews. Fix what we already saw, sweep the rest, then polish.

## Known issues (found by observation during capture)
1. **Damage sensitivity too high** — minor steering causes "Wheel damage" and "2 tyres burst"
   within seconds of normal driving. Tune thresholds; add a damage toggle for free drive.
2. **Recover in races** — pressing R repairs mid-race ("Car repaired"); consider adding a time
   penalty in races the way time trial does, or disabling in competitive play.
3. **Lane holding in Tour mode** — the car leaves the road easily through curves; strengthen
   Tour-mode assist for casual players.

## Checklist
- [ ] Fix all three issues above, with regression tests where logic-based
- [ ] Full bug sweep of every menu path (garage, route, race, trial, settings, photo, lobby)
- [ ] Polish: loading screen, first-run hints, controller prompts, error states
- [ ] `npm test` green + verification suite green + owner real-phone re-test

## Definition of done
Nothing a normal player does in the first hour breaks or frustrates the game.
