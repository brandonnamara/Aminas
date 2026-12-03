# Production deployment

**Live: https://aminas-light-and-shadow.vercel.app** — Vercel project `aminas-light-and-shadow` (account
`brandonnamara-5237`), created 3 December 2026 with the project owner's approval. First production deployment
`dpl_C7H85wkg1ZNQc7cJCcjxmfEZGxuD`, 11:31 UTC: v1.0.0, build `6e2f80f05471`, from commit `b6c5169` (branch `release/v1.0.0`),
deployed with **`vercel.noindex.json`** (noindex kept for the initial release period, as the owner decided). Public, no
sign-in protection. Not connected to Git: pushing never deploys.

The testing project (`aminas-testing`, https://aminas-testing.vercel.app) is separate and stays as it is (v1.0.0-rc.1,
`a3248c65c720`).

## Recovery artefacts

* Branch `release/v1.0.0-rc.1` (commit `e1bd899`) rebuilds the validated candidate `a3248c65c720` with
  `node tools/build-release.js --channel rc --approved --rc 1`; the same build is live on the testing project.
* Branch `release/v1.0.0` (commit `b6c5169`) rebuilds `6e2f80f05471` byte for byte with
  `node tools/build-release.js --channel prod --approved` (checked: identical output).
* Branch `backup/main-0fc9e368` keeps the old `main`. (Matching tags exist in the workspace clone; tag pushes were refused there.)

## Files

| File | Purpose |
|---|---|
| `vercel.json` | Production headers without `X-Robots-Tag: noindex`, for when the owner decides to allow search engines |
| `vercel.noindex.json` | The same with `noindex, nofollow`. **In use for v1.0.0** (copied as `vercel.json` into the upload folder) |
| `.vercelignore` | Keeps `.env*`, `.vercel`, logs and `node_modules` out of the upload |

Both configurations:
* Upload the validated release as static files (`outputDirectory: "site"`, no build or install command on Vercel), so
  the files served are exactly the ones validated.
* Never cache `sw.js` (`no-cache, no-store`, `Service-Worker-Allowed: /`).
* Never cache `index.html`, `build-info.js`, the inventory or the manifest.
* Keep everything else for 5 minutes with revalidation. The service worker keeps its own versioned copies for offline
  use.
* Set the right types: the manifest as `application/manifest+json`, the models as `model/gltf-binary`. JavaScript, CSS,
  PNG and WebP are typed by Vercel.
* Send `nosniff` and `no-referrer`.

HTTPS and HSTS are Vercel's defaults. The service worker is served from the root, so its scope is the whole site.

## Project name

`aminas-light-and-shadow`, granted exactly as requested on 3 December 2026 (the address had answered
`404 DEPLOYMENT_NOT_FOUND` before). Saves and Home Screen installs belong to this address, so it should be kept.

## Steps (as followed for v1.0.0; repeat for each release)

1. From the approved commit, run `node tools/build-release.js --channel prod --approved --out <dir>`. It is stamped
   v1.0.0 and must print `valid`.
2. Run the full regression on that commit.
3. Make a fresh folder with `site/` (the output), this `vercel.json` (or the noindex one) and `.vercelignore`.
4. Run `vercel link --project aminas-light-and-shadow` (or `vercel project add`), then delete the `.env.local` it
   writes.
5. Run `vercel deploy --prod`.
6. Verify on the live address:
   * every file matches the inventory's SHA-256;
   * developer paths return 404;
   * the headers above are present;
   * the manifest, the service worker scope `/`, offline readiness and the 3D island all work;
   * there are no requests to other sites.
7. The project owner installs it on the iPhone, from the production address, and checks it.

## Rollback

There is no earlier production deployment yet. For v1.0.0 itself, the fallback is the release candidate: build it from
`release/v1.0.0-rc.1` and deploy it to this project. It has the same save schema (6), so it opens every v1.0.0 save. For any
later release, roll back to the previous production deployment as below.

* **Hosting:** in Vercel → the production project → Deployments, "Promote to Production" on the previous good
  deployment. With the CLI, `vercel rollback <deployment-url>` does the same in seconds. Installed apps then see the
  previous build as an update, and "Restart to update" moves them to it.
* **Phones:** every installed copy keeps the previous build. If a new build fails to start, the kept one opens with
  the save. Updates and rollbacks never modify saves.
* **Procedure:**
  1. Stop announcing the release.
  2. Roll back.
  3. Confirm the address serves the previous build id (`/build-info.js`).
  4. Record the defect.
  5. Fix it on a branch.
  6. Make a new release candidate.
  7. Run the regression.
  8. Redeploy.
* **Saves and schema:** the save schema stays 6 for v1.0.0, so any kept or rolled-back build can open the save. A
  future schema change would need its own rollback plan, because a newer save is refused by an older build and is
  never overwritten.
