---
name: performance-mobile-tuning
description: Make Strada smooth on weak phones — presets, thermals, battery, load times.
---

# Mobile performance tuning

## Why it matters
Weak phones write the reviews. The engine already has six quality presets and adaptive
resolution — this skill tunes the defaults and proves the results.

## Current status in this repo
- Six fidelity presets + adaptive resolution exist (`src/fidelity.js`) ✅
- Phone-appropriate defaults and measured targets: NOT YET TUNED ❌

## Checklist
- [ ] Target frame budget: 30 fps stable on a 3-year-old mid-range phone, 60 fps on flagship
- [ ] Device-class auto-select (detect GPU class → default preset, overridable)
- [ ] Reduce first-load time on mobile networks (asset budget, lazy decode)
- [ ] 10-minute thermal/battery drive test on real phone (part of skill 4)
- [ ] No resolution thrash (adaptive resolution must settle, verified in capture)

## Definition of done
A cheap phone holds its frame rate for a full session without burning the player's hands.
