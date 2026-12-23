---
name: real-device-qa
description: Test Strada on real phones and fix what breaks — the owner's phone is the QA lab.
---

# Real device QA

## Why it matters
Ratings are decided in the first 30 seconds on real, mid-range phones. The sandbox cannot
hold a real phone — the owner's device is the QA lab, and the suite below is the script.

## Current status in this repo
- 21 interface tests + many `tools/check-*.mjs` scripts exist ✅
- BUG SEEN IN CAPTURE: damage sensitivity is far too high — minor steering produces
  "Wheel damage / 2 tyres burst" within seconds ❌
- Real-phone test matrix: NOT YET RUN ❌

## Checklist
- [ ] Run full suite: `npm test`, `npm run verify:route`, `npm run verify:portable`,
      `node tools/check-interface.mjs` and friends — all green
- [ ] Owner test matrix on real phone: boot time, 10-min drive (heat/battery), touch controls,
      menus readable, audio, race with 5 AI, rain weather, photo save
- [ ] Fix damage sensitivity (skill 8) and re-test
- [ ] Log every issue found with device model + fix or known-issue list

## Definition of done
A stranger's mid-range phone runs Strada smoothly for 10 minutes without crashes,
overheating, or unfair damage — verified on real hardware, not emulators.
