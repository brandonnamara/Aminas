# Aminas — MacBook Pro setup

For the MacBook Pro (Apple M5, 24 GB, 1 TB, current macOS). This gets a working development environment for the
existing web/PWA game: plain JavaScript and three.js r170, no bundler. The architecture is unchanged. Read
[`DEVELOPMENT-HANDOVER.md`](DEVELOPMENT-HANDOVER.md) for the project's state.

Never paste passwords or tokens into a chat with any assistant. Sign in to GitHub and Vercel in the browser.

## 1. Base tools

```sh
xcode-select --install                     # Git, compilers, python3
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
# follow Homebrew's last message to add it to your PATH (eval "$(/opt/homebrew/bin/brew shellenv)" in ~/.zprofile)
brew install git gh nvm
brew install --cask visual-studio-code     # optional, also: blender, blockbench
mkdir -p ~/.nvm && cat >> ~/.zshrc <<'EOF'
export NVM_DIR="$HOME/.nvm"; . "/opt/homebrew/opt/nvm/nvm.sh"
EOF
source ~/.zshrc
nvm install 22 && nvm alias default 22     # Node 22 LTS (22.23.4 was used for v1.0.0); npm 10 comes with it
node --version && npm --version
```

Claude Code and Codex install as their own instructions describe. Point both at the repository folder, and give them
`DEVELOPMENT-HANDOVER.md` first.

## 2. Get the repository

Keep it **outside iCloud-synced folders**. `~/Developer` is a good place.

```sh
gh auth login                              # GitHub.com → HTTPS → sign in with the browser
mkdir -p ~/Developer && cd ~/Developer
git clone https://github.com/brandonnamara/Aminas.git aminas     # about 1 GB with history (mostly screenshots in docs/)
cd aminas
git checkout p24-release-candidate
git config user.name "<your name>" && git config user.email "<your email>"
git status                                 # clean
```

All branches are on GitHub, and nothing else is needed to build the game. The owner's concept art and the Tripo
originals are separate (HANDOVER §15).

## 3. Developer tools (outside the repository)

The repository has no `package.json`, and it stays that way. The tests load Playwright through `NODE_PATH`.

```sh
mkdir -p ~/Developer/aminas-devtools && cd ~/Developer/aminas-devtools
npm init -y >/dev/null
npm install playwright@1.63.0 vercel@68.2.0
npx playwright install chromium            # the Chromium build this Playwright expects
echo 'export NODE_PATH="$HOME/Developer/aminas-devtools/node_modules"' >> ~/.zshrc
echo 'export PATH="$HOME/Developer/aminas-devtools/node_modules/.bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
node -e "require('playwright'); console.log('playwright ok')"
vercel --version                           # 68.2.0
```

Optional, only for preparing new 3D models (§6):

```sh
cd ~/Developer/aminas-devtools && npm install @gltf-transform/core@4 @gltf-transform/functions@4 @gltf-transform/extensions@4 meshoptimizer sharp
```

## 4. Check that the Mac reproduces the release

```sh
cd ~/Developer/aminas
node tools/build-release.js --channel prod --approved --out /tmp/aminas-prod-check
# must print build 6e2f80f05471 and "valid". This only builds a folder; nothing is deployed.
```

The same id means the Mac makes byte-identical output to the live release.

## 5. Run the game locally

```sh
cd ~/Developer/aminas
node -e "require('./tests/server')().then(s => console.log(s.url))"
# open the printed http://localhost:<port>/ in Safari or Chrome; Ctrl+C stops it
```

* **What this runs:** the source tree, with developer tools on (developer panel: Settings → tap the version seven
  times) and no offline support. Edit a file and reload.
* **Offline, install and updates:** to try those, build and serve a folder. Service workers work on `localhost`:
  ```sh
  node tools/build-release.js --dev && cd dist-dev && python3 -m http.server 8001   # http://localhost:8001/
  ```
* **On the iPhone over Wi-Fi:** use `http://<Mac's IP>:<port>/`. It works, but with no offline support, because a
  phone needs HTTPS for that. For offline testing on the phone use the testing address (a deploy, with approval).
* **Phone view in Safari:** Develop → Enter Responsive Design Mode, choose an iPhone, landscape. In Chrome:
  DevTools → device toolbar.

## 6. Tests, builds, models

```sh
cd ~/Developer/aminas
node tests/save24.test.js                                   # one Node suite, seconds
node tests/browser-touch23b.test.js                         # one browser suite
caffeinate -dimsu node tests/run-all.js 2>&1 | tee ~/aminas-regression-mac.log      # the full regression, keeps the Mac awake
grep -oE "[0-9]+ passed, [0-9]+ failed" ~/aminas-regression-mac.log | awk '{p+=$1;f+=$3} END {print p" passed, "f" failed"}'
git checkout -- docs/ui/screens15d/status-chips.png         # a test rewrites this screenshot; restore it before committing
```

* **Expected result:** v1.0.0 ran **3,813 passed, 0 failed** on Linux.
* **This is the first macOS run.** Chromium on Apple silicon draws WebGL differently from the cloud's software
  renderer, so timing and frame-based checks are the ones most likely to differ. Record the first Mac result as its
  own baseline, look into any failure, and never loosen a check to make it pass.
* **Resuming:** an interrupted run resumes with `FROM=<suite file> node tests/run-all.js`.

**Builds** (rc and prod need the owner's approval):
```sh
node tools/build-release.js --channel test --out /tmp/aminas-test
```

**Preparing an approved `.glb` model** (the tools are ES modules, so run them from the tools folder):
```sh
cp tools/optimize-model.mjs ~/Developer/aminas-devtools/
node ~/Developer/aminas-devtools/optimize-model.mjs in.glb assets/models/name.glb --tris 96000 --color 2048 --normal 1024
node ~/Developer/aminas-devtools/optimize-model.mjs in.glb assets/models/name-lite.glb --tris 10000 --color 1024 --normal 512
node ~/Developer/aminas-devtools/optimize-model.mjs in.glb assets/models/name-saver.glb --tris 5000 --color 512 --normal 256
```

Blender and Blockbench export `.glb` for this step. Any new model needs the owner's approval first.

## 7. Safari and the iPhone

1. **Mac:** Safari → Settings → Advanced → turn on "Show features for web developers".
2. **iPhone:** Settings → Apps → Safari → Advanced → **Web Inspector** on.
3. **Connect:** cable the iPhone to the Mac and choose "Trust". Then open the game on the phone, either in Safari or
   from the Home Screen app.
4. **Inspect:** in Mac Safari, choose **Develop → (the iPhone's name) → the Aminas page**. The tabs you need are
   Console, Network, Storage (service worker, Cache Storage, Local Storage) and Timelines (memory and frames).

Write physical-device results into `docs/IPHONE-FEEDBACK.md`, kept apart from automated results. The open owner
check is `docs/IPHONE-CHECKLIST.md` section 34 (production).

## 8. Git tags (owner action, outstanding)

The cloud workspace could not push tags. From the Mac:

```sh
cd ~/Developer/aminas
git tag -a v1.0.0       b6c5169f2a14483cb17add1c49be64d1b5b7f299 -m "Aminas: Light & Shadow v1.0.0 (build 6e2f80f05471)"
git tag -a v1.0.0-rc.1  e1bd8997cf26f30cc817008d10869bf084f2a65e -m "v1.0.0-rc.1 (build a3248c65c720)"
git tag -a main-pre-1.0.0 0fc9e368c84b7fc71c991fae68cddb9a791ba458 -m "main before v1.0.0"
git push origin v1.0.0 v1.0.0-rc.1 main-pre-1.0.0
git ls-remote --tags origin
```

## 9. Vercel (link only; no deploys without approval)

```sh
vercel login                                   # browser sign-in; account brandonnamara-5237
mkdir -p ~/Developer/aminas-deploy/testing ~/Developer/aminas-deploy/production
cd ~/Developer/aminas-deploy/testing    && vercel link --yes --project aminas-testing
cd ~/Developer/aminas-deploy/production && vercel link --yes --project aminas-light-and-shadow
vercel project ls                              # both projects listed
```

Each upload folder holds:
* `site/`: a build;
* `vercel.json`: a copy of `deploy/production/vercel.noindex.json`;
* `.vercelignore`: a copy of `deploy/production/.vercelignore`.

`vercel link` may add a `.gitignore` or `.env*` file to the folder; `.vercelignore` keeps them out of the upload. The
release steps and rollback are in `deploy/production/README.md`. Check a deploy with:

```sh
node deploy/scripts/verify.js
```

`verify.js` checks the testing address; to check another address, change `U` at the top of the file.

**During the pause: no deployment.** Both addresses stay exactly as they are, because installs and saves belong to
them.

## 10. VS Code and macOS settings

* **Open the folder:** `code ~/Developer/aminas`.
* **Extensions:** ESLint and Prettier are optional, but **do not reformat existing files**. The code style is dense
  on purpose, and reformatting would bury real changes. Turn off format-on-save for this workspace.
* **Search exclusions:** exclude `docs/ui`, `docs/audit*`, `dist`, `dist-dev` and `tests/shots*` from search and the
  file watcher (`files.watcherExclude`, `search.exclude`). They are large.
* **Spotlight:** System Settings → Spotlight → Search Privacy → add `~/Developer/aminas-devtools`, and the repository
  if indexing slows test runs.
* **Long runs:** use `caffeinate` as shown above, and keep the Mac on power.
* **Time Machine:** back up `~/Developer`. Saves and exported save files you keep, for example
  `~/Documents/Aminas saves/`, should be backed up too.
