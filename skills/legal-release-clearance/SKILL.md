---
name: legal-release-clearance
description: Legal clearance for worldwide publication of Strada — licenses, privacy policy, age rating, terms.
---

# Legal & release clearance

## Why it matters
Worldwide publishing without legal clearance gets apps removed from stores and can create
real liability (GDPR in Europe). This skill closes every legal gap before the public launch.

## Current status in this repo (audited 2026-12-23)
- Game code, original assets, procedural generators, Blender scenes: **MIT** (LICENSE) ✅
- Game music Highline.mp3 / Afterglow.mp3: **original, generated in-house** by `art/score.py`,
  ID3 artist "Strada" ✅ — safe to ship worldwide and in trailers.
- Three.js + QR Code Generator notices bundled (THREE-LICENSE.txt, QR-LICENSE.txt) ✅
- Official film music (Nihilore, Scott Buckley): CC BY 4.0, NOT bundled — when posting those
  films the 4-line credits in FILMS.md must be copied into the description ⚠️
- MISSING: privacy policy, terms of use, content/age rating, store data-safety forms ❌

## Checklist
- [ ] Privacy policy (localStorage prefs + multiplayer session data; GDPR/CCPA wording)
- [ ] Terms of use (free game, no warranty, MIT notice retained)
- [ ] Age rating questionnaire prepared (IARC: no violence/sex/gambling → lowest rating)
- [ ] Store data-safety form answers prepared (no data collected by default)
- [ ] Confirm: no personal data in analytics (none shipped yet — keep it that way until skill 10)
- [ ] Credits screen inside the game (MIT notice + library notices + music credit)

## Definition of done
A reviewer can publish Strada to itch.io and Google Play without a single legal doubt,
and every asset in the build is provably free to ship worldwide.
