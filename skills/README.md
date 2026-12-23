# Strada Release Skill System

Goal: publish Strada WORLDWIDE, playable on ALL devices (phone, tablet, desktop).

Each skill folder holds a `SKILL.md` with: why it matters, current status in this repo,
a concrete checklist, and a definition of done. Skills are ranked by release priority.

## S-tier — release blockers (do first)
| # | Skill | Why it is critical |
|---|-------|--------------------|
| 1 | `legal-release-clearance` | Stores and countries reject games without privacy policy / ratings. Assets must be provably free to ship. |
| 2 | `all-devices-pwa` | "All devices" includes iPhone/iPad, which cannot install APKs. An installable PWA is the honest universal answer. |
| 3 | `store-publication` | The world cannot play what it cannot find. Free global launchpad (itch.io) + Play Store readiness. |
| 4 | `real-device-qa` | First impressions become reviews forever. Must run well on real, weak phones. |

## A-tier — competitive quality
| # | Skill | Why it matters |
|---|-------|----------------|
| 5 | `arabic-localization` | Full Arabic (RTL) + English UI. 400M+ Arabic speakers worldwide. |
| 6 | `performance-mobile-tuning` | Weak phones decide ratings. Presets, heat, battery, load times. |
| 7 | `store-presentation` | Store page, screenshots, trailer v2, vertical TikTok cut, AR/EN copy. |
| 8 | `bugfix-polish` | Known bugs fixed (damage sensitivity!) and polish pass before public eyes. |

## B-tier — after launch
9. `multiplayer-worldwide` — deploy the existing WebRTC/relay server globally (costs, moderation).
10. `analytics-privacy-safe` — know your players without breaking privacy (GDPR-safe).
11. `monetization` — itch.io payments / premium, only after a player base exists.

## How we work
1. Pick one skill, follow its checklist end to end, mark status in this file.
2. Every change ships with `npm test` green and the verification suite run.
3. The owner (Katsuragi) tests on a real phone at the end of every skill.
