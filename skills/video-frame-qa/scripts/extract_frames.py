#!/usr/bin/env python3
"""Extract timestamped QA frames and a contact sheet with ffmpeg/ffprobe."""
import argparse, json, math, subprocess, sys
from pathlib import Path

def run(cmd):
    return subprocess.run(cmd, check=True, text=True, capture_output=True)

def probe(video):
    out = run(["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", str(video)]).stdout
    data = json.loads(out)
    duration = float(data["format"]["duration"])
    streams = data.get("streams", [])
    v = next((s for s in streams if s.get("codec_type") == "video"), {})
    a = next((s for s in streams if s.get("codec_type") == "audio"), None)
    return {
        "file": str(video), "duration_seconds": duration,
        "width": v.get("width"), "height": v.get("height"),
        "video_codec": v.get("codec_name"), "audio_codec": a.get("codec_name") if a else None,
        "size_bytes": int(data["format"].get("size", 0)),
    }

def main():
    p = argparse.ArgumentParser()
    p.add_argument("video")
    p.add_argument("--out", required=True)
    p.add_argument("--times", default="", help="extra comma-separated seconds")
    p.add_argument("--scene-threshold", type=float, default=None)
    args = p.parse_args()
    video, out = Path(args.video).expanduser(), Path(args.out).expanduser()
    if not video.is_file():
        sys.exit(f"video not found: {video}")
    out.mkdir(parents=True, exist_ok=True)
    meta = probe(video)
    d = meta["duration_seconds"]
    times = [0.0, d*0.10, d*0.25, d*0.50, d*0.75, d*0.90, max(0.0, d-0.05)]
    if args.times:
        times += [float(x) for x in args.times.split(",") if x.strip()]
    times = sorted({round(min(max(t, 0.0), max(0.0, d-0.01)), 3) for t in times})
    frames = []
    for i, t in enumerate(times, 1):
        name = f"frame-{i:02d}-{t:.2f}s.jpg"
        run(["ffmpeg", "-v", "error", "-ss", str(t), "-i", str(video),
             "-frames:v", "1", "-q:v", "2", "-y", str(out/name)])
        frames.append({"time_seconds": t, "file": name})
    if args.scene_threshold is not None:
        run(["ffmpeg", "-v", "error", "-i", str(video), "-vf",
             f"select='gt(scene,{args.scene_threshold})',scale=640:-2",
             "-vsync", "vfr", "-q:v", "3", "-y", str(out/"scene-%03d.jpg")])
    from PIL import Image, ImageDraw
    cols = min(4, len(frames)); rows = math.ceil(len(frames)/cols)
    cell_w, cell_h, label_h = 360, 360, 40
    sheet = Image.new("RGB", (cols*cell_w, rows*(cell_h+label_h)), "black")
    draw = ImageDraw.Draw(sheet)
    for i, f in enumerate(frames):
        img = Image.open(out/f["file"]).convert("RGB")
        img.thumbnail((cell_w, cell_h))
        x = (i % cols)*cell_w + (cell_w-img.width)//2
        y = (i // cols)*(cell_h+label_h)
        sheet.paste(img, (x, y))
        label = f"{f['time_seconds']:.2f}s"
        tx = (i % cols)*cell_w + (cell_w-draw.textlength(label))//2
        draw.text((tx, y+cell_h+10), label, fill="white")
    sheet.save(out/"contact-sheet.jpg", quality=92)
    meta.update({"frames": frames, "contact_sheet": "contact-sheet.jpg",
                 "scene_threshold": args.scene_threshold})
    (out/"qa.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2)+"\n")
    print(json.dumps(meta, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
