# -*- coding: utf-8 -*-
"""
تحويل GIF ملون إلى مانغا أبيض وأسود عالية الجودة (بدون تشوه أو هالات).

المعالجة:
1) نجيب الإطار كرمادي حقيقي (L) — صفر ألوان.
2) تنعيم ضوضاء الضغط: Median 3x3 مخلوط مع الأصل (55%) عشان الخطوط تبقى حادة.
3) UnsharpMask خفيف جدًا (45% / radius 1.0) — بدون هالات.
4) مستويات (levels) محسوبة من كل الفريمات: الأسود = المئين 1%، الأبيض = 99.3%
   عشان الصورة الداكنة تفتح وتصير الأبيض ورقي والأسود غني.
5) منحنى تباين لطيف (1.17) + gamma 0.95 + قصّ 1.5% أطراف فقط.
6) باليتة رمادية واحدة ثابتة (256 درجة) لكل الإطارات + بدون dithering:
   صفر وميض، صفر banding، صفر بكسلات ملونة.
7) الحفاظ على: المقاس، مدة كل إطار، loop=0.

الاستخدام:
    python manga_convert.py "assets/yoruichi&soi-fon.gif" "manga_output.gif"
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageSequence

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else r"assets\yoruichi&soi-fon.gif")
DST = Path(sys.argv[2] if len(sys.argv) > 2 else "manga_output.gif")

# ===== إعدادات المعالجة =====
DENOISE_BLEND = 0.55      # نسبة خلط الـ Median مع الصورة الأصلية
SHARP_RADIUS = 1.0
SHARP_PERCENT = 45
SHARP_THRESHOLD = 2
CONTRAST = 1.17
GAMMA = 0.95
BLACK_PCT = 1.0           # المئين اللي يصير أسود
WHITE_PCT = 99.3          # المئين اللي يصير أبيض
CLIP_LOW = 0.015
CLIP_HIGH = 0.985
LEVELS = 256              # درجات الرمادي في الباليتة الثابتة


def load_frames(path: Path):
    im = Image.open(path)
    size = im.size
    loop = im.info.get("loop", 0)
    frames, durations, disposals = [], [], []
    for frame in ImageSequence.Iterator(im):
        durations.append(frame.info.get("duration", 100))
        disposals.append(frame.info.get("disposal", 0))
        frames.append(frame.convert("RGB").convert("L"))  # رمادي حقيقي
    return frames, durations, disposals, size, loop


def global_levels(frames) -> tuple[float, float]:
    """نحسب الأسود والأبيض من عيّنة موزعة على كل الفريمات (قيمة ثابتة = لا وميض)."""
    step = max(1, len(frames) // 24)
    sample = np.stack([np.asarray(f, dtype=np.float32) for f in frames[::step]])
    lo = float(np.percentile(sample, BLACK_PCT))
    hi = float(np.percentile(sample, WHITE_PCT))
    if hi - lo < 10:
        lo, hi = 0.0, 255.0
    return lo, hi


def clean_gray(frame: Image.Image) -> Image.Image:
    """تنعيم الضوضاء مع الحفاظ على الخطوط."""
    med = frame.filter(ImageFilter.MedianFilter(3))
    mixed = Image.blend(med, frame, 1.0 - DENOISE_BLEND)
    return mixed.filter(
        ImageFilter.UnsharpMask(radius=SHARP_RADIUS, percent=SHARP_PERCENT, threshold=SHARP_THRESHOLD)
    )


def tone_curve(frame: Image.Image, lo: float, hi: float) -> Image.Image:
    x = (np.asarray(frame, dtype=np.float32) - lo) / (hi - lo)
    x = np.clip(x, 0.0, 1.0) ** GAMMA
    x = np.clip((x - 0.5) * CONTRAST + 0.5, 0.0, 1.0)
    x[x < CLIP_LOW] = 0.0
    x[x > CLIP_HIGH] = 1.0
    return Image.fromarray(np.clip(np.round(x * 255.0), 0, 255).astype(np.uint8))


def gray_palette(levels: int) -> Image.Image:
    pal = Image.new("P", (1, 1))
    entries = [round(i * 255 / (levels - 1)) for i in range(levels)]
    flat = []
    for g in entries:
        flat += [g, g, g]
    flat += [0] * (768 - len(flat))
    pal.putpalette(flat)
    return pal


def main() -> None:
    frames, durations, _, size, loop = load_frames(SRC)
    lo, hi = global_levels(frames)
    palette = gray_palette(LEVELS)

    out = []
    for frame in frames:
        g = tone_curve(clean_gray(frame), lo, hi)
        # quantize بباليتة ثابتة وبدون dithering → ألوان رمادية بحتة وبدون وميض
        out.append(g.quantize(palette=palette, dither=Image.Dither.NONE))

    out[0].save(
        DST,
        save_all=True,
        append_images=out[1:],
        duration=durations,
        loop=loop,
        optimize=True,
        disposal=0,
    )
    print(
        f"saved: {DST} | frames={len(out)} | size={size} | loop={loop} | "
        f"levels={LEVELS} | levels_in=[{lo:.0f},{hi:.0f}]"
    )


if __name__ == "__main__":
    main()
