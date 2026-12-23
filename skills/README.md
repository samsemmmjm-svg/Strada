# Strada Release Skill System

Goal (owner decision 2026-12-23): publish Strada WORLDWIDE, on ANDROID PHONES ONLY,
FREE ($0 budget), ENGLISH language. Owner works alone from a phone.

Each skill folder holds a `SKILL.md` with why it matters, current status, a checklist and
a definition of done.

## ACTIVE — do now (free, Android, English)
| # | Skill | Why |
|---|-------|-----|
| 1 | `design-production` | With $0, presentation IS the marketing. Icon, download page, trailers, screenshots. |
| 2 | `store-publication` (free channels only) | GitHub Releases APK + public web download page + free launchpads. |
| 3 | `bugfix-polish` | Known bugs fixed (damage sensitivity!) before worldwide eyes. |
| 4 | `real-device-qa` | Owner's Android phone is the QA lab. |

## PARKED — later (owner decision: no money / no iOS / English-only for now)
- `all-devices-pwa` (iPhone/iPad) — parked: Android only for now
- `arabic-localization` — parked: English version targets the whole world
- `performance-mobile-tuning` — folded into real-device-qa until needed
- `legal-release-clearance` — still required before any store submission (privacy policy first)
- `store-presentation` — folded into design-production
- B-tier: multiplayer-worldwide, analytics-privacy-safe, monetization — parked until players exist

## How we work
1. Pick one ACTIVE skill, finish its checklist, mark status here.
2. Every change ships with `npm test` green.
3. Owner tests the APK on a real Android phone after every production change.
