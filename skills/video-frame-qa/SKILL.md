# Video Frame QA

Written on 2026-12-22. Use it to inspect generated or edited video before adoption or publication.

## Boundary

- Inspecting a video does not authorize generating, regenerating, editing, uploading, or publishing it.
- Use subscription-included generation quota purposefully; do not burn scarce quota on low-quality, purposeless retries.
- A technically valid file is not a quality pass. Adoption and final publication still need the user's exact-version confirmation and, where the platform requires it, AI-generation labeling.
- Never judge a whole video from one cover frame or from the generation prompt alone.

## Prepare evidence

1. Record the exact file, version, source or model, prompt or edit intent, duration, resolution, frame rate, audio presence, and intended platform.
2. Run the local extractor:

   `python3 skills/video_frame_qa/scripts/extract_frames.py <video> --out <directory>`

   Defaults extract the first frame, frames at 10/25/50/75/90 percent, and the last frame, then build a labeled contact sheet and `qa.json`. Add `--times 1.2,3.5,7.0` for known transitions, captions, gestures, or suspected defects. Add `--scene-threshold 0.35` when scene cuts matter.
3. Inspect the contact sheet first, then open individual frames at full size wherever text, hands, faces, identity, or fine detail matters.
4. Check audio separately when speech, music, lip sync, or caption timing matters. Frame QA does not prove audio quality.

## Inspect

Check each sampled point against the intended shot:

- **Identity and continuity:** face, hair, clothing, character design, object count, background, lighting, and camera position do not drift without intent.
- **Anatomy and motion:** hands, fingers, limbs, feet, joints, contact with objects, gravity, and motion direction remain plausible between adjacent frames.
- **Text and layout:** captions, titles, signs, numbers, and UI are readable, correctly spelled, inside safe areas, and not clipped by platform controls.
- **Composition:** subject is framed as intended; aspect ratio, crop, headroom, and cover frame work on the target platform.
- **Temporal defects:** flicker, morphing, duplicated limbs or objects, abrupt cuts, frozen spans, black frames, compression blocks, and watermark or logo artifacts.
- **Narrative:** each shot shows one clear idea; transitions support the script rather than merely looking busy.
- **Audio-visual fit:** voiceover, captions, music, and visual emphasis land at the same moment; no silent gaps or clipped endings.

For short-form AI explainer videos, also check plain-language captions, one idea per video, template consistency, AI voiceover clarity, and AI-generation labeling.

## Report

Report by timestamp, not vague overall impressions:

- **Pass:** sampled evidence supports adoption, with any residual risk named.
- **Fix:** exact timestamp, defect, likely cause only when evidence supports it, and the smallest repair or regeneration change.
- **Reject:** identity, anatomy, text, narrative, or platform-safety failure that local repair cannot credibly fix.

State what was sampled and what was not checked. A contact sheet cannot prove every frame, lip sync, or audio quality. When a defect may occur between samples, extract denser frames around that timestamp before deciding.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.
