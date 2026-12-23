---
name: arabic-localization
description: Full Arabic (RTL) plus English localization of the whole game interface.
---

# Arabic localization (i18n)

## Why it matters
The owner's world — and 400M+ people — read Arabic. A game that speaks your language sells
in your region and stands out worldwide. Strada's UI is currently English-only.

## Current status in this repo
- All UI strings live in src/menu.js, src/settings.js, src/hud files (centralizable) ✅
- No i18n layer exists yet ❌

## Checklist
- [ ] Extract every visible string into one `src/i18n.js` dictionary (en + ar)
- [ ] Arabic translation of menus, HUD, settings, race/trial copy, notifications
- [ ] RTL layout support (menu alignment, number/unit handling, mixed AR+EN)
- [ ] Language switch in Settings (auto-detect browser language, default by locale)
- [ ] Verify screenshots of every screen in Arabic, on phone and desktop

## Definition of done
Switching to Arabic makes the entire game — menus, HUD, race, garage, photo mode —
read right-to-left in clear Arabic with no clipped or untranslated strings.
