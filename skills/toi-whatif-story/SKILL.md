---
name: toi-whatif-story
description: TOI-style faceless "what if you..." 3D-look story pipeline distilled from the TOI/Miko replication tutorial (Claude + ElevenLabs + skill file) and adapted to our old code-drawn engine. Use when building or continuing a narrated cartoon story part (bag story parts 1-8), planning shots from a merged voiceover, staging a growing-prop gag (heavier bag per lie), or setting approval gates before rendering.
---

# TOI-Style "What If" Story Pipeline — old-engine edition

Distilled from the public tutorial that breaks down how to replicate the
TOI/Miko look (Ai Professor, "How to Create Animated Stories Like TOI &
Miko Using Claude AI!", 2026-12-28, youtube.com/watch?v=bqgHWYGcHd8) plus
the CafeBiz analysis of the TOI channel (@TOI-Histoire: faceless French
"what if" stories, 15-22 min, ~231M views in 54 days; production widely
believed to be AI-tooled with Claude + ElevenLabs-style voices).

The original method targets AI image/video generators. **Our edition keeps
the same gates and story craft but renders on the existing code-drawn
engine** (`youtube-channel/bag-story/film-engine`, sprites on 3D sets,
`film.js` shots timed to `audio/timings.json`). Story craft details live in
sibling skill `skills/yalla-story/`; frame-level QC method in
`skills/video-frame-qa/`. Read both when they apply.

## Standing rules (non-negotiable)

- **The voiceover is final.** Never trim, stretch, or re-time it. Every
  shot is timed to it. Merged VO for the bag story:
  `audio/vo-merged-clean.mp3` (1261.1 s) + `audio/timings.json` (514 lines).
- **Original characters only.** House style (outlines, big painted faces,
  squash-and-stretch) may be learned; never copy another channel's
  character. Hero Alto: red jacket, cream disc + red "A" badge.
- **Approval gates before spending render time.** Story beat-map → look
  frames → full render → dense QC. The tutorial's core warning: skip a
  gate and you end up with still images playing, not a film.
- **One impossible rule, escalating.** Everyday setting + one toy-physics
  rule (every lie = +kg). Each escalation gets an on-screen counter card
  (reference gag: "+1 kg/jour", "730 kg"). Numbers are story beats.
- **Hook first, twist last.** The first line frames the most dramatic
  image; the last line lands the turn. Mid-story, end parts on a line
  that aches ("وذنبك صار أثقل من شنطتك") and open the next part on motion.
- **Output is an MP4 file**, 16:9, matching reference performance
  (fast ~2 s cuts synced to narration lines, dynamic cameras, dense
  distinct crowds). Deliverable preview settings: see "Render" below.
- **Be honest about ears.** Timing/loudness are measurable; listening is
  not. Always name the exact lines the user must ear-check.

## The eight stages (tutorial → our engine)

### 1. Analyze the reference before touching anything
Tutorial: study viral TOI/Miko videos frame by frame.
Ours: contact sheets of the reference (231 frames @1/5 s in `/tmp/refqc`),
measured beats: cut ≈ every 2 s on VO lines, POV/overhead/tracking
cameras, fingers wrapping grips, crowds of *distinct* characters,
on-screen counters/speeds/step-counts, watermark ignored.
Never claim a shot is "QC'd" from one midpoint frame.

### 2. Story gate — beat map first
Tutorial: pick a mood (comedy/horror/emotional/suspense/love), write
script with hook → escalating problems → twist; user approves the story
before any visuals.
Ours: one row per shot: `time | VO line | picture | camera | prop-sync
note`. Shot starts come from `timings.json`; cut 0.05-0.15 s **before**
the line that needs the picture. New shot ≈ every VO line (1.0-2.3 s
shots in `yalla-story`; our parts run ~2-4 s per line, grouped pairs OK).
Deliver the beat map for approval (Gate 1) before writing shot code.
Worked example: `youtube-channel/bag-story/part3-beatmap.md`.

### 3. Character sheets — consistency is manufactured here
Tutorial: generate character sheets (poses + expressions), approve sizes
of the hero prop at every story stage (the bag at 2/5/10/.../1000 kg).
Ours: cast in `film-engine/src/film/cast.js` + rig expressions in
`src/engine/rig.js`. Rules learned the hard way:
- Background students are **new distinct characters** (hair, clothes,
  faces). Copy-pasting two characters across four desks was explicitly
  rejected by the user.
- The hero prop needs a **size/weight ladder** matching the script's
  numbers; each rung is a state the rig/set must support (drag, immovable,
  floor-thud, bench-shadow).
- Expressions are story beats: neutral→happy→worried→shocked→forced-laugh
  →wince. Swap mid-shot when the VO turns.

### 4. Scene storyboard — look frames before animation
Tutorial: generate every scene image (47 in the demo), check actions,
bag size per scene, approve, *then* animate.
Ours: write the shot, render look frames (`fixlook*`) at start/mid/end of
key shots, fix composition/crops/contacts, only then full render.
Camera rules from our QC history: raise camera **and** aim together for
head crops; seated kids facing the teacher need the opposite `headYaw`
sign; foreground heads eat the frame bottom — shift camera/aim; a NW
camera behind Khalid fixes two-shots that SE cameras block.

### 5. Voice — one voice, many directions (if re-voicing)
Tutorial trick: a single AI voice (ElevenLabs "Bunty Expressive" in the
demo) plays every character via per-line direction tags — name, tone,
emotion in brackets above each dialogue; order of lines must be perfect
or sync dies.
Ours: VO already exists and is final (merged, silences normalized). If a
line is ever re-voiced, follow the tutorial format exactly. Mapping for
the bag story: narrator/Alto/Khalid/teacher/mum/coach tags per line in
`timings.json` order; verify part seams textually against `script-v4.txt`
headings before trusting the merge.

### 6. Sync — picture follows the voice, not the clock
Tutorial: upload the MP3 back to Claude; it matches voice to script and
scenes, adds pauses where animation needs them *without changing words*.
Ours: `timings.json` onsets are truth (mean +0.15 s algorithmic; spot-
checked). Props that touch hands attach to the computed hand pose
(`handBagAt` / `carryFist` from `go()`), **never** fixed world
coordinates — fixed offsets float (the worn-bag bug). Verified anchors
(bag story): bottle-in-fist `PALM=[.38,1.12,1.66]`, bottle on desk
`BD=[.85,.88,.98]`, board face z=-3.02. Dust puffs: opacity ≤.24,
scale ≤~.145 or they read as white blobs.

### 7. Assemble & render — MP4 out, loudness measured
Tutorial: add music + SFX under the voice, render final (demo 1080p).
Ours: music/SFX minimal, under VO (levels per `yalla-story`: music 20%,
effects 30%). Render via `studio.py`; delivered parts 1-2 preview measured
**−19.95 LUFS / TP −1.89 / LRA 5.70**, zero black/freeze. Plain
`volume=1.6dB` hits this; `alimiter` overshoots TP — don't. Reference
itself is only 640×360@25 fps (loudness −16.17 LUFS) — performance match
matters more than pixels. Downmix `public/vo.wav` mono 24 kHz before pack.

### 8. Package — title, description, thumbnail (optional last stage)
Tutorial: Claude writes title/description/tags and generates thumbnails
that tease the counter ("0 kg vs 1000 kg") without spoiling the twist.
Ours: only when the user asks (a PIL thumbnail was previously abandoned).
Title formula to reuse: the impossible rule, stated as a dare
("تخيّل شنطتك صارت أثقل من البيت…").

## The escalation ladder (bag story, parts 1-8)

Each lie costs kilos; the counter card and the room's reaction escalate
together. Current rungs: 2 kg (wake) → 5 (first lie) → 10 (part 1 end) →
20 (bottle lie, part 2) → **23 (denying Khalid, part 3)** → **25
("الفصل ضيق" lie)** → **30 ("خالد مريض" lie)** → … → mothers'-meeting and
finale rungs in parts 4-8. Motifs that must recur: floor-crack/thud gags
at each +5, the empty seat beside Alto (class → bench → …), Khalid's
distance growing (help → suspect → avoid → gone), sweat-drop on each lie.

## Per-part checklist

1. Beat map written from `timings.json` + `script-v4.txt`; seams checked
   textually (part N last line vs part N+1 first line vs script headings).
2. Gate 1: user approves beat map (and ear-checks the two seam lines).
3. Shots coded in `film.js` with T0 offset (p3 336.7, p4 494.1, p5 646.2,
   p6 819.4, p7 965.9, p8 1112.9); `end` raised only at the very end.
4. Gate 2: look frames for key shots (contacts, counters, crowd, crops).
5. Render preview; Gate 3: dense QC — start/mid/end frames per shot,
   contact sheets viewed full-size (see `video-frame-qa`); audio onsets
   spot-checked numerically, ear-checks named for the user.
6. Upload MP4 to Drive; report size/duration/loudness; commit film.js.

## Sources

- Ai Professor (2026-12-28) "How to Create Animated Stories Like TOI &
  Miko Using Claude AI!" — youtube.com/watch?v=bqgHWYGcHd8 (workflow,
  single-voice trick, skill-file gates).
- CafeBiz (2026-12-30) TOI channel analysis — cafebiz.vn (subs/views,
  AI-production belief, Claude+ElevenLabs replication note).
- Sibling skills: `yalla-story` (Arabic what-if craft, itself credited to
  a free "toi-style" skill), `video-frame-qa` (dense QC method).
