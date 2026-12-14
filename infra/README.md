# Infrastructure - portal hosting

Azure Front Door serves the portal Static Web App through the `route-site`
catch-all (`/*`). The portal has no embedded reference application or persona
import relay.

## Files

| File | Purpose |
|------|---------|
| `frontdoor.bicep` | Front Door profile, endpoint, site origin group/origin and catch-all route. |
| `frontdoor.parameters.json` | Example parameters; supply the portal SWA hostname. |
| `deploy-frontdoor.ps1` | Resolve an existing portal SWA hostname and deploy the template. |

## Provisioning

Authenticate Azure CLI in the intended subscription, deploy the portal SWA
(`../deploy.ps1`), then run `./deploy-frontdoor.ps1` with the matching resource
group, SWA, profile and endpoint names. Build with `npm run build -- --base=/`
for root hosting. GitHub Pages uses the default `/agentic-loop/` build instead.

## Production releases

Pushes to `main` run `.github/workflows/deploy-afd.yml`, which builds the root
site, uses GitHub OIDC to publish to `stapp-agentic-loop-livetest` in
`rg-agentic-loop-livetest`, and purges the `afd-agentic-loop` endpoint cache.
The separate Pages workflow publishes the same source with its Pages base path.
`public/staticwebapp.config.json` supplies the portal's SPA navigation fallback.

### SWA content limit and demo videos

The legacy SWA has a 262,144,000-byte (250 MiB) content limit. Demo videos alone
exceed it, so the Azure workflow runs `node scripts/prepare-swa.mjs` after the
root-base build. This changes only `dist/`: it replaces each copied video with
an explicit `302` route to the same file under
`https://aiappsgbb.github.io/agentic-loop/videos/`, excludes `/videos/*` from the
SPA fallback, and removes the duplicate video files from the Azure upload.
Other routes, fallback exclusions and headers are preserved. The step fails
before upload if the remaining content still exceeds the limit or required
build files are missing.

GitHub Pages retains all videos; its build does not run this preparation step.
Publish new or changed videos there before deploying the Azure package that
references them. The existing video player and bookmarked media URLs follow
the media redirects, while page URLs remain on the legacy site.

## Legacy-site migration notice

The Azure build sets `VITE_SHOW_MIGRATION_BANNER=true` to show a persistent,
non-dismissible notice linking to `https://aka.ms/agentic-loop`. It appears on
every page, including through Front Door, and stays visible while scrolling.
The sidebar and mobile menu adjust to the notice's height when its text wraps.
There is no automatic page redirect: the legacy site and its deep links remain usable.

The flag is enabled only on the Azure workflow's build step. GitHub Pages and
normal local builds leave it unset and do not show the notice. To preview the
legacy experience locally, run:

```bash
VITE_SHOW_MIGRATION_BANNER=true npm run dev -- --base=/
```

The existing post-deployment Front Door cache purge also publishes banner
changes. Removing the build flag and redeploying removes the notice.

## Retired reference integration

Kratos is no longer part of the portal. The frontend routes `/reference/kratos`
and `/kratos` fall through to the standard not-found page; nested legacy paths
do the same. `VITE_KRATOS_BASE` and `VITE_KRATOS_STANDALONE_URL` are no longer used.

After a successful SWA upload, the production workflow lists Front Door routes
and deletes only `route-kratos` and `route-kratos-api` if present. Deletion errors
fail the release. Repeat runs are safe when those routes are already absent.
The remaining `route-site` sends their former paths to the portal.

This explicit retirement is required because incremental ARM deployments do not
delete resources omitted from Bicep. Running `deploy-frontdoor.ps1` alone does
not retire old routes; use the production workflow for existing deployments.
The standalone frontend, backend, Entra registration and unused origin groups
are intentionally not deleted or changed by this portal release.
