# Aminas visual checks

Pushes and pull requests run on macOS. The workflow checks the baseline rules, local servers and packaged web build, then captures six Chromium views. The CI job uses a read-only token and has no deployment step.

To reproduce the visual checks from the repository root, use Python 3.12 and Node 22.

```sh
python3 -m venv /tmp/aminas-visual
/tmp/aminas-visual/bin/python -m pip install -r ci/visual/requirements.txt
npm ci --prefix ci/visual --ignore-scripts
ci/visual/node_modules/.bin/playwright install chromium
node ci/visual/capture.cjs tests/shots-ci/current
/tmp/aminas-visual/bin/python ci/visual/compare.py tests/shots-ci/current tests/shots-ci/report
```

Review summary.md and the PNGs in the report or download the seven-day Actions artifact. Each image shows the reference, current frame and differences in pink. The browser uses a seeded session and the battery-saver graphics setting. The Forge views hide the animated background. These are browser sizes rather than physical devices.

Each scenes.json entry gives width, height, maximum percentage changed and maximum change within any of 12 × 8 tiles. Checks use 512-pixel-wide comparisons with a per-channel tolerance of 32. After reviewing intended changes, append `--approve title` to the comparison command to replace only the title reference locally. Rerun the comparison without that option before committing.
