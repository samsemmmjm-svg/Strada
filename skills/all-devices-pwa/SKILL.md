---
name: all-devices-pwa
description: Make Strada installable and playable on every device — iPhone, iPad, Android, tablet, desktop — via PWA.
---

# All devices — PWA

## Why it matters
"All devices" includes iPhone and iPad, which cannot install APK files. The game already runs
in any WebGL browser and already has a tested touch layout (`tools/check-interface.mjs`).
An installable Progressive Web App is the honest, store-free answer for iOS, tablets and desktop.

## Current status in this repo
- Web build works (`dist/`, `play/Strada.html` portable) ✅
- Android APK shipped via `android/` + GitHub Actions ✅
- Touch layout for phones already implemented and tested ✅
- MISSING: web app manifest, service worker, icons, iOS install meta tags ❌

## Checklist
- [ ] `manifest.webmanifest` (name, icons 192/512 + maskable, standalone, landscape orientation)
- [ ] Service worker: precache the game shell, runtime-cache assets, offline play works
- [ ] iOS meta tags (apple-mobile-web-app-capable, touch icons, status bar style)
- [ ] Install prompt UX (in-game "Install" hint, shown once, dismissible)
- [ ] Verify on iPhone Safari (Add to Home Screen → opens fullscreen, landscape)
- [ ] Verify on Android Chrome (install prompt → APK-like experience)
- [ ] Verify on desktop Chrome/Edge (install as app)

## Definition of done
A player on iPhone, Android, tablet or desktop installs Strada in under 10 seconds
and plays fullscreen with no browser chrome — no store account required.
