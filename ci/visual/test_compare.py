import json, subprocess, sys, tempfile, unittest
from pathlib import Path
from PIL import Image
from compare import HERE, SCENES, compare


class VisualTests(unittest.TestCase):
    def test_noise_and_local_change(self):
        a = Image.new("RGB", (512, 288), "white")
        b = Image.new("RGB", a.size, (246, 246, 246))
        self.assertEqual(compare(a, b)[:2], (0, 0))
        b.paste("black", (0, 0, 35, 30))
        total, peak, _ = compare(a, b)
        self.assertLess(total, 1)
        self.assertGreater(peak, 50)

    def test_bad_inputs(self):
        with tempfile.TemporaryDirectory() as d:
            folder = Path(d)
            first, second, third = list(SCENES)[:3]
            Image.new("RGB", tuple(SCENES[first][:2]), "lime").save(
                folder / (first + ".png")
            )
            Image.new("RGB", (2, 2)).save(folder / (second + ".png"))
            report = folder / "out"
            import os

            env = os.environ.copy()
            env.pop("GITHUB_STEP_SUMMARY", None)
            proc = subprocess.run(
                [sys.executable, HERE / "compare.py", folder, report],
                env=env,
                stdout=subprocess.PIPE,
            )
            self.assertEqual(proc.returncode, 1)
            result = json.loads((report / "results.json").read_text())
            self.assertGreater(result[first]["percent"], 90)
            self.assertFalse(result[first]["passed"])
            self.assertIn("expected", result[second]["error"])
            self.assertIn("error", result[third])
            self.assertTrue((report / (first + ".png")).exists())


if __name__ == "__main__":
    unittest.main()
