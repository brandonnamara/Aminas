"""Compare fresh screenshots against versioned references. Exit nonzero on any failure."""

import argparse, json, os, sys
from pathlib import Path
from PIL import Image, ImageChops

HERE = Path(__file__).resolve().parent
SCENES = json.loads((HERE / "scenes.json").read_text())
BASE = HERE / "baseline"


def load(path, w, h):
    with Image.open(path) as image:
        if image.size != (w, h):
            raise ValueError(f"{path.name}: got {image.size}, expected {(w, h)}")
        return image.convert("RGB").resize(
            (512, round(512 * h / w)), Image.Resampling.LANCZOS
        )


def compare(expected, actual):
    if actual.size != expected.size:
        raise ValueError("Baseline dimensions changed")
    r, g, b = ImageChops.difference(expected, actual).split()
    mask = ImageChops.lighter(ImageChops.lighter(r, g), b).point(
        lambda x: 255 if x > 32 else 0
    )
    changed = 100 * mask.histogram()[255] / (mask.width * mask.height)
    peak = 100 * mask.resize((12, 8), Image.Resampling.BOX).getextrema()[1] / 255
    triptych = Image.new("RGB", (mask.width * 3, mask.height))
    triptych.paste(expected)
    triptych.paste(actual, (mask.width, 0))
    highlight = actual.point(lambda x: x // 4)
    highlight.paste((255, 40, 100), (0, 0, *mask.size), mask)
    triptych.paste(highlight, (mask.width * 2, 0))
    return changed, peak, triptych


def main():
    p = argparse.ArgumentParser()
    p.add_argument("captures", type=Path)
    p.add_argument("report", type=Path)
    p.add_argument("--approve", nargs="+", choices=list(SCENES))
    a = p.parse_args()
    if a.approve:
        if os.getenv("CI"):
            p.error("Reference updates are local only")
        images = {k: load(a.captures / (k + ".png"), *SCENES[k][:2]) for k in a.approve}
        BASE.mkdir(exist_ok=True)
        for name, image in images.items():
            image.save(BASE / (name + ".png"))
        return 0
    a.report.mkdir(parents=True, exist_ok=True)
    results = {}
    for name, (w, h, limit, local) in SCENES.items():
        filename = name + ".png"
        try:
            actual = load(a.captures / filename, w, h)
            with Image.open(BASE / filename) as ref:
                change, peak, view = compare(ref.convert("RGB"), actual)
            view.save(a.report / filename)
            results[name] = dict(
                passed=change <= limit and peak <= local,
                percent=round(change, 3),
                peak=round(peak, 2),
                limit=limit,
                tile_limit=local,
            )
        except (OSError, ValueError) as exc:
            results[name] = dict(passed=False, error=str(exc))
    lines = [
        "## Visual regression",
        "",
        "| Scene | Result | Changed % / limit | Peak tile % / limit |",
        "|---|---|---|---|",
    ]
    for name, r in results.items():
        row = "PASS" if r["passed"] else "FAIL"
        if "error" in r:
            lines.append(f"| {name} | FAIL | {r['error']} | — |")
        else:
            lines.append(
                f"| {name} | {row} | {r['percent']} / {r['limit']} | {r['peak']} / {r['tile_limit']} |"
            )
    report = "\n".join(lines) + "\n"
    print(report)
    (a.report / "results.json").write_text(json.dumps(results, indent=2))
    (a.report / "summary.md").write_text(report)
    if os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as f:
            f.write(report)
    return int(not results or any(not r["passed"] for r in results.values()))


if __name__ == "__main__":
    sys.exit(main())
