"""Builds the "I made an app. Again." reel: 1080x1920, 30 fps, silent (add trending audio in Instagram)."""
import os, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, FPS = 1080, 1920, 30
ROOT = sys.argv[1]
SRC, OUT, TMP = f"{ROOT}/src", f"{ROOT}/out", f"{ROOT}/tmp"
os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
FONT_LIGHT = "/usr/share/fonts/opentype/inter/InterDisplay-Light.otf"
FONT_REG = "/usr/share/fonts/opentype/inter/InterDisplay-Regular.otf"
FONT_MED = "/usr/share/fonts/opentype/inter/InterDisplay-Medium.otf"
FAMILY = sys.argv[2]
HALO_ICON = sys.argv[3]


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(r.stderr[-3000:]); raise SystemExit(1)


def text_file(name, s):
    p = f"{TMP}/{name}.txt"
    open(p, "w").write(s)
    return p


def dt(textfile, font, size, y, start, x="56", color="white", alpha_in=0.25):
    # fades in at `start`, stays until the end of the segment
    a = f"if(lt(t,{start}),0,min(1,(t-{start})/{alpha_in}))"
    return (f"drawtext=fontfile={font}:textfile={textfile}:fontsize={size}:fontcolor={color}:"
            f"x={x}:y={y}:line_spacing={int(size*0.06)}:alpha='{a}':shadowcolor=black@0.35:shadowx=0:shadowy=2")


def eyebrow(start=0.0):
    return dt(text_file("eyebrow", "AFFELION"), FONT_MED, 26, 64, start, alpha_in=0.01, color="white@0.85")


# Bottom gradient so captions read on every photo
grad = Image.new("RGBA", (W, H), (0, 0, 0, 0))
g = ImageDraw.Draw(grad)
for yy in range(H):
    t = max(0, (yy - H * 0.52) / (H * 0.48))
    g.line([(0, yy), (W, yy)], fill=(0, 0, 0, int(200 * t ** 1.4)))
grad.save(f"{TMP}/grad.png")

# Photo crops (x, y, w, h) to 9:16, framed on the face
CROPS = {
    "p3019.png": (6, 258, 1248, 2219),
    "p2843.jpg": (0, 0, 1449, 2576),
    "p2813.jpg": (0, 0, 1449, 2576),
    "p3156.jpg": (40, 0, 856, 1522),
}


WARM = "eq=contrast=1.06:saturation=1.08:gamma=1.03,colorbalance=rs=0.03:bs=-0.03:rm=0.02:bm=-0.02"
NEUTRAL = "eq=contrast=1.07:saturation=0.92:gamma=1.04,colorbalance=rs=-0.06:gs=-0.01:bs=0.04:rm=-0.05:bm=0.03:rh=-0.02"


def photo_segment(name, src, dur, texts, zoom_from=1.0, zoom_to=1.06, punch=False, grade=WARM):
    x, y, w, h = CROPS[src]
    n = int(dur * FPS)
    zexpr = (f"if(lt(on,6),{zoom_from}+0.10*(1-on/6),{zoom_from}+({zoom_to}-{zoom_from})*on/{n})" if punch
             else f"{zoom_from}+({zoom_to}-{zoom_from})*on/{n}")
    flt = (f"[0:v]crop={w}:{h}:{x}:{y},scale=2160:3840,"
           f"zoompan=z='{zexpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s={W}x{H}:fps={FPS},"
           # flattering grade: warm, a touch more contrast and color, soft glow, gentle vignette
           f"{grade},"
           "split[a][b];[b]gblur=sigma=22[bb];[a][bb]blend=all_mode=screen:all_opacity=0.20,"
           "vignette=angle=PI/5[base];"
           "[1:v]format=rgba[g];[base][g]overlay=0:0,"
           + ",".join([eyebrow()] + texts) + ",format=yuv420p[v]")
    run(["ffmpeg", "-v", "error", "-y", "-loop", "1", "-i", f"{SRC}/{src}", "-loop", "1", "-i", f"{TMP}/grad.png",
         "-filter_complex", flt, "-map", "[v]", "-t", str(dur), "-r", str(FPS), "-c:v", "libx264", "-crf", "16",
         "-preset", "medium", f"{TMP}/{name}.mp4"])


def clip_segment(name, start, dur):
    run(["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-i", f"{SRC}/orig.mp4", "-t", str(dur), "-an",
         "-vf", f"fps={FPS},scale={W}:{H},format=yuv420p", "-c:v", "libx264", "-crf", "16", f"{TMP}/{name}.mp4"])


def icons_segment(name, dur):
    """Pop, Bible, Kind tick in one by one; then Affelion Halo arrives bigger, with a soft bloom."""
    fam = Image.open(FAMILY).convert("RGBA")
    boxes = {"pop": 72, "bible": 292, "kind": 512}
    for k, x0 in boxes.items():
        ic = fam.crop((x0, 215, x0 + 175, 390)).resize((236, 236), Image.LANCZOS)
        mk = Image.new("L", (236, 236), 0); ImageDraw.Draw(mk).rounded_rectangle([0, 0, 235, 235], 54, fill=255)
        ic.putalpha(mk); ic.save(f"{TMP}/icon-{k}.png")
    halo = Image.open(HALO_ICON).convert("RGBA").resize((420, 420), Image.LANCZOS)
    m = Image.new("L", halo.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, 419, 419], 94, fill=255)
    halo.putalpha(m); halo.save(f"{TMP}/icon-halo.png")
    bloom = Image.new("RGBA", (900, 900), (0, 0, 0, 0)); b = ImageDraw.Draw(bloom)
    for r, c in [(330, (214, 190, 255, 90)), (260, (255, 205, 215, 80)), (200, (180, 235, 205, 70))]:
        b.ellipse([450 - r, 450 - r, 450 + r, 450 + r], fill=c)
    bloom.filter(ImageFilter.GaussianBlur(70)).save(f"{TMP}/bloom.png")
    small = [("pop", 0.15), ("bible", 0.50), ("kind", 0.85)]
    halo_t = 1.45
    inputs, f = [], [f"color=c=0x0b0b0d:s={W}x{H}:r={FPS}:d={dur}[bg0]"]
    last = "bg0"
    for i, (k, t0) in enumerate(small):
        inputs += ["-loop", "1", "-i", f"{TMP}/icon-{k}.png"]
        x = 92 + i * 312
        f.append(f"[{i}:v]format=rgba,fade=in:st={t0}:d=0.18:alpha=1[i{i}]")
        f.append(f"[{last}][i{i}]overlay=x={x}:y=430:enable='gte(t,{t0})'[o{i}]"); last = f"o{i}"
    inputs += ["-loop", "1", "-i", f"{TMP}/bloom.png", "-loop", "1", "-i", f"{TMP}/icon-halo.png"]
    f.append(f"[3:v]format=rgba,fade=in:st={halo_t}:d=0.5:alpha=1[bl]")
    f.append(f"[{last}][bl]overlay=x=(W-w)/2:y=880:enable='gte(t,{halo_t})'[ob]")
    # Halo icon pops in with a small overshoot
    k = f"((t-{halo_t})/0.3)"
    s = f"if(lt(t,{halo_t}),0.05,if(lt({k},1),0.6+0.46*{k},max(1,1.06-({k}-1)*0.2)))"
    f.append(f"[4:v]format=rgba,scale=w='trunc(420*{s}/2)*2':h='trunc(420*{s}/2)*2':eval=frame,"
             f"fade=in:st={halo_t}:d=0.15:alpha=1[hi]")
    f.append(f"[ob][hi]overlay=x=(W-w)/2:y=1120-h/2:enable='gte(t,{halo_t})'[oh]")
    labels = [dt(text_file("ic1", "Pop."), FONT_LIGHT, 44, 690, 0.15, x="92+(236-tw)/2"),
              dt(text_file("ic2", "Bible."), FONT_LIGHT, 44, 690, 0.50, x="404+(236-tw)/2"),
              dt(text_file("ic3", "Kind."), FONT_LIGHT, 44, 690, 0.85, x="716+(236-tw)/2"),
              dt(text_file("ic4", "And now…"), FONT_LIGHT, 56, 300, 1.15, x="(w-tw)/2", color="white@0.8"),
              dt(text_file("ic5", "Affelion Halo"), FONT_LIGHT, 92, 1430, halo_t + 0.25, x="(w-tw)/2"),
              dt(text_file("ic6", "App number four. Yes, again."), FONT_LIGHT, 44, 1560, halo_t + 0.6, x="(w-tw)/2", color="white@0.8")]
    f.append(f"[oh]{eyebrow()}," + ",".join(labels) + ",format=yuv420p[v]")
    run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(f), "-map", "[v]", "-t", str(dur),
         "-r", str(FPS), "-c:v", "libx264", "-crf", "16", f"{TMP}/{name}.mp4"])


PREVIEW = sys.argv[4]  # app preview, 886x1920, real app UI

# Rounded phone-screen mask for the app footage
APP_H = 1500; APP_W = 692; APP_Y = 70
mk = Image.new("L", (APP_W, APP_H), 0)
ImageDraw.Draw(mk).rounded_rectangle([0, 0, APP_W - 1, APP_H - 1], 46, fill=255)
mk.save(f"{TMP}/appmask.png")


def app_segment(name, start, dur, big, small, small_delay=0.35):
    """Real app footage as a phone screen on a blurred copy of itself, with a caption band below."""
    flt = (f"[0:v]fps={FPS},split[a][b];"
           f"[a]scale={W}:-2,crop={W}:{H},gblur=sigma=40,eq=brightness=-0.5:saturation=1.2[bg];"
           f"[b]scale={APP_W}:{APP_H},format=rgba[fg0];[1:v]format=gray,scale={APP_W}:{APP_H}[m];"
           f"[fg0][m]alphamerge[fg];"
           f"[bg][fg]overlay=x=({W}-{APP_W})/2:y={APP_Y},"
           + dt(text_file(name + "a", big), FONT_LIGHT, 74, 1630, 0.1, x="(w-tw)/2") + ","
           + dt(text_file(name + "b", small), FONT_LIGHT, 40, 1736, small_delay, x="(w-tw)/2", color="white@0.78")
           + ",format=yuv420p[v]")
    run(["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-i", PREVIEW, "-loop", "1", "-i", f"{TMP}/appmask.png",
         "-filter_complex", flt, "-map", "[v]", "-t", str(dur), "-an", "-c:v", "libx264", "-crf", "16",
         f"{TMP}/{name}.mp4"])


def clip_with_top_caption(name, start, dur, big, small):
    top = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(top)
    for yy in range(520):
        d.line([(0, yy), (W, yy)], fill=(0, 0, 0, int(190 * (1 - yy / 520) ** 1.3)))
    top.save(f"{TMP}/topgrad.png")
    flt = (f"[0:v]fps={FPS},scale={W}:{H}[c];[1:v]format=rgba[g];[c][g]overlay=0:0,"
           + dt(text_file(name + "a", big), FONT_LIGHT, 64, 200, 0.1) + ","
           + dt(text_file(name + "b", small), FONT_LIGHT, 40, 290, 0.5, color="white@0.8")
           + ",format=yuv420p[v]")
    run(["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-i", f"{SRC}/orig.mp4", "-loop", "1", "-i", f"{TMP}/topgrad.png",
         "-filter_complex", flt, "-map", "[v]", "-t", str(dur), "-an", "-c:v", "libx264", "-crf", "16",
         f"{TMP}/{name}.mp4"])


BIG, SMALL = 92, 46
segments = []

# 1. The promise
photo_segment("s1", "p3019.png", 2.5, [
    dt(text_file("s1a", "Me, last month:"), FONT_LIGHT, SMALL, 1440, 0.1, color="white@0.85"),
    dt(text_file("s1b", "“I’m done\nmaking apps.”"), FONT_LIGHT, BIG, 1510, 0.4)])
segments.append("s1")
# 2. The turn
photo_segment("s2", "p2843.jpg", 1.3, [dt(text_file("s2a", "Also me:"), FONT_LIGHT, BIG, 1560, 0.05)],
              zoom_from=1.0, zoom_to=1.08, punch=True, grade=NEUTRAL)
segments.append("s2")
# 3. Original footage: "I've been building something."
clip_segment("s3", 0.0, 2.4); segments.append("s3")
# 4. The family, plus one
icons_segment("s4", 3.1); segments.append("s4")
# 5. How it works, in the real app
app_segment("a1", 2.3, 2.5, "Step 1: Look at your phone.", "You already do this all day.")
app_segment("a2", 6.0, 2.6, "Step 2: Finger on the camera.", "It reads your actual heartbeat.")
app_segment("a3", 9.0, 1.9, "Step 3: Say something.", "It only hears your tone, not your words.")
app_segment("a4", 11.4, 2.8, "Then you get your color.", "Hers is Magenta. Mine changes daily.")
app_segment("a5", 17.3, 3.0, "With receipts.", "Every color traces to a number.")
app_segment("a6", 21.7, 2.0, "Made for your Story.", "Obviously.")
segments += ["a1", "a2", "a3", "a4", "a5", "a6"]
# 6. Her own portraits: "Made from your real heartbeat."
clip_with_top_caption("s5", 5.0, 2.2, "Yes, I tested it on myself.", "A lot.")
segments.append("s5")
# 7. The joke
photo_segment("s7", "p2813.jpg", 2.9, [
    dt(text_file("s7a", "Me waiting on App Review:"), FONT_LIGHT, SMALL, 1440, 0.1, color="white@0.85"),
    dt(text_file("s7b", "Totally calm."), FONT_LIGHT, BIG, 1510, 0.55)], zoom_from=1.02, zoom_to=1.08, grade=NEUTRAL)
segments.append("s7")
# 8. The end card
photo_segment("s8", "p3156.jpg", 3.6, [
    dt(text_file("s8a", "Affelion Halo"), FONT_REG, SMALL, 1380, 0.1, color="white@0.9"),
    dt(text_file("s8b", "Coming soon."), FONT_LIGHT, BIG + 8, 1446, 0.35),
    dt(text_file("s8c", "Your heartbeat, in color."), FONT_LIGHT, SMALL - 4, 1580, 0.8, color="white@0.85"),
    dt(text_file("s8d", "(Already planning the next one.)"), FONT_LIGHT, 34, 1760, 2.2, color="white@0.6")],
    zoom_from=1.0, zoom_to=1.05)
segments.append("s8")

with open(f"{TMP}/list.txt", "w") as fh:
    for s in segments:
        fh.write(f"file '{TMP}/{s}.mp4'\n")
run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{TMP}/list.txt",
     "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-shortest",
     "-c:v", "libx264", "-crf", "17", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
     "-c:a", "aac", "-b:a", "128k", f"{OUT}/affelion-halo-app-again.mp4"])
print("ok")
