# -*- coding: utf-8 -*-
"""اختبارات آلية لملف manga_output.gif — تطبع PASS/FAIL لكل فحص وتخرج بكود 1 عند أي فشل."""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageSequence

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else r"assets\yoruichi&soi-fon.gif")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "manga_output.gif")

results: list[tuple[bool, str]] = []


def check(ok: bool, msg: str) -> None:
    results.append((bool(ok), msg))
    print(("PASS" if ok else "FAIL"), "-", msg)


def read_gif(path: Path):
    im = Image.open(path)
    meta = {"size": im.size, "loop": im.info.get("loop", 0)}
    p_frames, rgb_frames, durations, gray_palettes = [], [], [], []
    for f in ImageSequence.Iterator(im):
        durations.append(f.info.get("duration"))
        p = f.copy()
        p_frames.append(p)
        rgb_frames.append(p.convert("RGB"))
        pal = p.getpalette()
        if pal:
            gray_palettes.append(tuple(pal))
    meta["durations"] = durations
    meta["frames"] = len(p_frames)
    return meta, p_frames, rgb_frames, gray_palettes


def lum_stats(rgb_frames):
    arr = np.stack([np.asarray(f.convert("L"), dtype=np.float32) for f in rgb_frames])
    means = arr.reshape(len(arr), -1).mean(axis=1)
    jumps = np.abs(np.diff(means)) if len(means) > 1 else np.array([0.0])
    flat = arr.ravel()
    return {
        "mean": float(flat.mean()),
        "p1": float(np.percentile(flat, 1)),
        "p99": float(np.percentile(flat, 99)),
        "white_ratio": float((flat >= 250).mean()),
        "black_ratio": float((flat <= 5).mean()),
        "max_jump": float(jumps.max()),
        "unique_grays": int(np.unique(arr.astype(np.uint8)).size),
    }


def main() -> None:
    check(OUT.exists() and OUT.stat().st_size > 0, f"الملف موجود ({OUT.stat().st_size if OUT.exists() else 0} بايت)")
    if not OUT.exists():
        sys.exit(1)

    sm, sp, srgb, spal = read_gif(SRC)
    om, op, orgb, opal = read_gif(OUT)

    check(om["size"] == sm["size"], f"المقاس مطابق {om['size']}")
    check(om["frames"] == sm["frames"], f"عدد الإطارات مطابق ({om['frames']})")
    check(om["loop"] == 0, f"التكرار لانهائي loop={om['loop']}")
    check(om["durations"] == sm["durations"], f"مدد الإطارات مطابقة ({sorted(set(om['durations']))} ms)")
    check(sum(om["durations"]) == sum(sm["durations"]), f"مجموع المدة {sum(om['durations'])} ms")

    bad_px = 0
    for f in orgb:
        a = np.asarray(f)
        bad_px += int(((a[..., 0] != a[..., 1]) | (a[..., 1] != a[..., 2])).sum())
    check(bad_px == 0, f"رمادي 100% (بكسلات ملونة: {bad_px})")

    # باليتة رمادية ومشتركة بين كل الإطارات اللي تحمل باليتة (الباقي يستخدم الباليتة العامة)
    pal_ok = bool(opal) and all(
        len(pal) >= 768 and all(pal[i] == pal[i + 1] == pal[i + 2] for i in range(0, 768, 3))
        for pal in opal
    )
    check(pal_ok, f"كل الباليتات رمادية (R=G=B) [{len(opal)} باليتة]")
    check(len(set(opal)) == 1, "باليتة واحدة ثابتة لكل الإطارات (بدون وميض)")

    st = lum_stats(orgb)
    sst = lum_stats(srgb)
    check(10 < st["mean"] < 200, f"متوسط السطوع منطقي ({st['mean']:.1f})")
    check(st["black_ratio"] < 0.12, f"نسبة الأسود الخالص مناسبة ({st['black_ratio']*100:.1f}%)")
    check(0.003 < st["white_ratio"] < 0.45, f"نسبة الأبيض النظيف مناسبة ({st['white_ratio']*100:.1f}%)")
    check(st["unique_grays"] >= 60, f"درجات رمادية كافية بدون banding ({st['unique_grays']} درجة)")
    # وميض: ما تتجاوزش قفزات السطوع بين الفريمات قفزات المصدر
    limit = max(3.0, sst["max_jump"] * 1.35)
    check(st["max_jump"] <= limit, f"ثبات الإضاءة بين الإطارات (أقصى قفزة {st['max_jump']:.2f} مقابل حد {limit:.2f})")
    check(st["p99"] > sst["p99"] + 10, f"تحسين المدى: p99 من {sst['p99']:.0f} إلى {st['p99']:.0f}")

    failed = [m for ok, m in results if not ok]
    print("\n" + ("ALL PASS" if not failed else f"FAILED ({len(failed)})"))
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
