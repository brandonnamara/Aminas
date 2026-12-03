# Production deployment configuration (prepared, not deployed)

**Nothing here has been deployed.** The production project does not exist yet. It is created only after the project
owner gives explicit final approval. The testing project (`aminas-testing`, https://aminas-testing.vercel.app) is
separate and stays as it is.

## Files

| File | Purpose |
|---|---|
| `vercel.json` | Production headers. The testing headers minus `X-Robots-Tag: noindex`, so search engines may list the game. Use it for a public launch |
| `vercel.noindex.json` | The same with `noindex, nofollow` kept, for a private launch. Rename it to `vercel.json` to use it |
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

Suggested: `aminas-light-and-shadow`.

On 3 December 2026, https://aminas-light-and-shadow.vercel.app answered `404 DEPLOYMENT_NOT_FOUND`, so no Vercel
deployment uses that name now. Whether Vercel grants it is only known when the project is created. If it is taken,
Vercel adds a suffix, as it did for `leonida-atlas-green`. `aminas.vercel.app` is already in use by someone else.

The account holds `aminas-testing`, `echoes-of-aether-game` and `leonida-atlas`, and nothing was changed in any of
them. **The production address should be decided once and kept:** saves and Home Screen installs belong to an address.
A custom domain is better chosen before launch than after.

## Steps, after approval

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
